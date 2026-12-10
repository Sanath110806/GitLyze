import express from 'express';
import { Analysis } from '../models/Analysis.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { fetchFileContent } from '../services/githubService.js';
import { answerCodebaseQuestion } from '../services/llmService.js';

const router = express.Router();

router.use(requireAuth);

function collectFilePaths(node, acc = []) {
  if (!node) return acc;
  if (node.type === 'file' && node.path) acc.push(node.path);
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectFilePaths(child, acc);
  }
  return acc;
}

/**
 * GET /api/chat/:analysisId
 * Retrieve chat messages for a user's analysis.
 */
router.get(
  '/:analysisId',
  asyncHandler(async (req, res) => {
    const analysis = await Analysis.findOne({
      _id: req.params.analysisId,
      userId: req.user._id,
    }).select('_id');

    if (!analysis) {
      throw new AppError('Analysis not found.', 404, 'ANALYSIS_NOT_FOUND');
    }

    const messages = await ChatMessage.find({
      analysisId: analysis._id,
      userId: req.user._id,
    }).sort({ createdAt: 1 });

    res.json({ messages });
  })
);

/**
 * POST /api/chat/:analysisId
 * Send a contextual codebase question for a user's analysis.
 */
router.post(
  '/:analysisId',
  asyncHandler(async (req, res) => {
    const { message } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      throw new AppError('Message cannot be empty.', 400, 'VALIDATION_ERROR');
    }
    if (message.trim().length > 4000) {
      throw new AppError('Message cannot exceed 4000 characters.', 400, 'VALIDATION_ERROR');
    }

    const analysis = await Analysis.findOne({
      _id: req.params.analysisId,
      userId: req.user._id,
    });

    if (!analysis) {
      throw new AppError('Analysis not found.', 404, 'ANALYSIS_NOT_FOUND');
    }

    const cleanQuestion = message.trim();
    const existingHistory = await ChatMessage.find({
      analysisId: analysis._id,
      userId: req.user._id,
    })
      .sort({ createdAt: 1 })
      .limit(20);

    // Opportunistically fetch up to 2 relevant files mentioned in the question if not already cached
    const storedPaths = new Set((analysis.contextSnippets || []).map((s) => s.path));
    const allRepoFiles = collectFilePaths(analysis.folderStructure, []);
    const qTokens = cleanQuestion
      .toLowerCase()
      .split(/[^a-z0-9_./-]+/)
      .filter((t) => t.length >= 3);

    const candidatePaths = allRepoFiles
      .filter((p) => !storedPaths.has(p) && qTokens.some((tok) => p.toLowerCase().includes(tok)))
      .slice(0, 2);

    const onDemandFiles = [];
    for (const filePath of candidatePaths) {
      try {
        const content = await fetchFileContent(
          analysis.owner,
          analysis.repositoryName,
          filePath,
          analysis.defaultBranch
        );
        if (content) {
          onDemandFiles.push({
            path: filePath,
            role: 'on-demand',
            size: content.length,
            excerpt: content.slice(0, 4000),
          });
        }
      } catch {
        // Ignore on-demand lookup failures (e.g. rate limits)
      }
    }

    const userMsg = await ChatMessage.create({
      userId: req.user._id,
      analysisId: analysis._id,
      role: 'user',
      message: cleanQuestion,
    });

    const { answer, referencedFiles } = await answerCodebaseQuestion({
      analysis,
      history: existingHistory,
      question: cleanQuestion,
      onDemandFiles,
    });

    const assistantMsg = await ChatMessage.create({
      userId: req.user._id,
      analysisId: analysis._id,
      role: 'assistant',
      message: answer,
      referencedFiles,
    });

    res.status(201).json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  })
);

/**
 * DELETE /api/chat/:analysisId
 * Clear chat history for an analysis.
 */
router.delete(
  '/:analysisId',
  asyncHandler(async (req, res) => {
    const analysis = await Analysis.findOne({
      _id: req.params.analysisId,
      userId: req.user._id,
    }).select('_id');

    if (!analysis) {
      throw new AppError('Analysis not found.', 404, 'ANALYSIS_NOT_FOUND');
    }

    await ChatMessage.deleteMany({
      analysisId: analysis._id,
      userId: req.user._id,
    });

    res.json({ message: 'Chat history cleared.' });
  })
);

export default router;
