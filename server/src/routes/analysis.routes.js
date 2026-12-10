import express from 'express';
import { Analysis } from '../models/Analysis.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  fetchFileContent,
  fetchRepositoryLanguages,
  fetchRepositoryMetadata,
  fetchRepositoryTree,
  parseGitHubUrl,
} from '../services/githubService.js';
import {
  buildBaselineAnalysis,
  buildFolderStructure,
  extractDependencies,
  selectImportantFiles,
} from '../services/analyzerService.js';
import { generateRepositoryInsights } from '../services/llmService.js';

const router = express.Router();

router.use(requireAuth);

/**
 * POST /api/analysis
 * Analyze a public GitHub repository (with per-user cache unless forceRefresh is true).
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { repositoryUrl, forceRefresh = false } = req.body || {};
    const { owner, repo, canonicalUrl } = parseGitHubUrl(repositoryUrl);

    if (!forceRefresh) {
      const cached = await Analysis.findOne({
        userId: req.user._id,
        owner: new RegExp(`^${owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
        repositoryName: new RegExp(`^${repo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      }).sort({ updatedAt: -1 });

      if (cached) {
        return res.status(200).json({
          analysis: cached,
          cached: true,
        });
      }
    }

    const metadata = await fetchRepositoryMetadata(owner, repo);
    const [languages, treeResult] = await Promise.all([
      fetchRepositoryLanguages(metadata.owner, metadata.repositoryName),
      fetchRepositoryTree(metadata.owner, metadata.repositoryName, metadata.defaultBranch),
    ]);

    const importantPaths = selectImportantFiles(treeResult.entries);
    const fileContentsMap = {};
    const contextSnippets = [];

    // Fetch selected important files concurrently in small batches
    const batchSize = 6;
    for (let i = 0; i < importantPaths.length; i += batchSize) {
      const batch = importantPaths.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (filePath) => {
          try {
            const content = await fetchFileContent(
              metadata.owner,
              metadata.repositoryName,
              filePath,
              metadata.defaultBranch
            );
            return { filePath, content };
          } catch {
            return { filePath, content: null };
          }
        })
      );

      for (const { filePath, content } of results) {
        if (content !== null) {
          fileContentsMap[filePath] = content;
          contextSnippets.push({
            path: filePath,
            role: filePath.toLowerCase().includes('readme') ? 'docs' : 'source',
            size: content.length,
            excerpt: content.slice(0, 6000),
          });
        }
      }
    }

    const dependencies = extractDependencies(fileContentsMap);
    const folderStructure = buildFolderStructure(treeResult.entries);
    const baseline = buildBaselineAnalysis({
      metadata,
      languages,
      entries: treeResult.entries,
      dependencies,
      fileContentsMap,
    });

    const insights = await generateRepositoryInsights({
      metadata,
      languages,
      entries: treeResult.entries,
      dependencies,
      snippets: contextSnippets,
      baseline,
    });

    const payload = {
      userId: req.user._id,
      repositoryUrl: metadata.repositoryUrl || canonicalUrl,
      owner: metadata.owner,
      repositoryName: metadata.repositoryName,
      defaultBranch: metadata.defaultBranch,
      description: metadata.description,
      stars: metadata.stars,
      forks: metadata.forks,
      openIssues: metadata.openIssues,
      license: metadata.license,
      sizeKb: metadata.sizeKb,
      primaryLanguage: metadata.primaryLanguage,
      languages,
      fileCount: treeResult.fileCount,
      directoryCount: treeResult.directoryCount,
      treeTruncated: treeResult.truncated,
      folderStructure,
      dependencies,
      architecture: insights.architecture,
      codeHealth: insights.codeHealth,
      contextSnippets: contextSnippets.slice(0, 18),
      analysisSource: insights.analysisSource,
      llmModelUsed: insights.llmModelUsed,
    };

    let analysis;
    if (forceRefresh) {
      analysis = await Analysis.findOneAndUpdate(
        {
          userId: req.user._id,
          owner: metadata.owner,
          repositoryName: metadata.repositoryName,
        },
        payload,
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    } else {
      analysis = await Analysis.create(payload);
    }

    res.status(201).json({
      analysis,
      cached: false,
    });
  })
);

/**
 * GET /api/analysis
 * List authenticated user's analyses (summary view).
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const analyses = await Analysis.find({ userId: req.user._id })
      .select('-contextSnippets -folderStructure -architecture.nodes -architecture.edges')
      .sort({ updatedAt: -1 })
      .limit(50);

    res.json({ analyses });
  })
);

/**
 * GET /api/analysis/:id
 * Get full analysis details if owned by authenticated user.
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!analysis) {
      throw new AppError('Analysis not found.', 404, 'ANALYSIS_NOT_FOUND');
    }

    res.json({ analysis });
  })
);

/**
 * DELETE /api/analysis/:id
 * Delete an analysis and its chat messages if owned by authenticated user.
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await Analysis.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      throw new AppError('Analysis not found.', 404, 'ANALYSIS_NOT_FOUND');
    }

    await ChatMessage.deleteMany({
      analysisId: deleted._id,
      userId: req.user._id,
    });

    res.json({ message: 'Analysis deleted successfully.', id: deleted._id.toString() });
  })
);

export default router;
