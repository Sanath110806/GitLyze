import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const GITHUB_API_BASE = 'https://api.github.com';

const IGNORED_PATH_SEGMENTS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  'out',
  'coverage',
  '__pycache__',
  '.venv',
  'venv',
  'target',
  'vendor',
  '.cache',
]);

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg', '.bmp', '.tiff',
  '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar', '.woff', '.woff2', '.ttf', '.eot',
  '.mp3', '.mp4', '.wav', '.avi', '.mov', '.exe', '.dll', '.so', '.dylib', '.bin',
  '.lock', '.pyc', '.class', '.jar',
]);

/**
 * Validate and extract { owner, repo } from a public GitHub repository URL.
 */
export function parseGitHubUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new AppError('Please provide a GitHub repository URL.', 400, 'INVALID_GITHUB_URL');
  }

  let candidate = rawUrl.trim();
  if (!candidate) {
    throw new AppError('Please provide a GitHub repository URL.', 400, 'INVALID_GITHUB_URL');
  }

  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(www\.)?github\.com\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(candidate)) {
      candidate = `https://github.com/${candidate}`;
    }
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new AppError('Invalid URL format. Example: https://github.com/expressjs/express', 400, 'INVALID_GITHUB_URL');
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    throw new AppError('URL must point to github.com.', 400, 'INVALID_GITHUB_URL');
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) {
    throw new AppError(
      'URL must include both repository owner and name (e.g., https://github.com/owner/repo).',
      400,
      'INVALID_GITHUB_URL'
    );
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');

  const validPart = /^[A-Za-z0-9_.-]+$/;
  if (!validPart.test(owner) || !validPart.test(repo)) {
    throw new AppError('Repository owner or name contains unsupported characters.', 400, 'INVALID_GITHUB_URL');
  }

  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'GitLyze-Analyzer/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
}

async function githubFetch(path) {
  const url = `${GITHUB_API_BASE}${path}`;
  let response;
  try {
    response = await fetch(url, {
      headers: buildHeaders(),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new AppError('GitHub API request timed out. Please try again.', 504, 'GITHUB_TIMEOUT');
    }
    throw new AppError('Unable to reach GitHub API. Check network connectivity.', 502, 'GITHUB_NETWORK_ERROR');
  }

  if (response.ok) {
    return response.json();
  }

  const remaining = response.headers.get('x-ratelimit-remaining');
  const resetHeader = response.headers.get('x-ratelimit-reset');

  if (response.status === 404) {
    throw new AppError(
      'Repository not found or is private. GitLyze currently analyzes public GitHub repositories only.',
      404,
      'REPO_NOT_FOUND'
    );
  }

  if (response.status === 401) {
    throw new AppError('Configured GITHUB_TOKEN is invalid or expired.', 502, 'GITHUB_AUTH_ERROR');
  }

  if (response.status === 429 || (response.status === 403 && remaining === '0')) {
    let waitText = 'shortly';
    if (resetHeader) {
      const resetMs = Number(resetHeader) * 1000 - Date.now();
      if (resetMs > 0) {
        const mins = Math.ceil(resetMs / 60000);
        waitText = `in about ${mins} minute${mins === 1 ? '' : 's'}`;
      }
    }
    throw new AppError(
      `GitHub API rate limit exceeded. Try again ${waitText} or configure GITHUB_TOKEN on the server.`,
      429,
      'GITHUB_RATE_LIMIT'
    );
  }

  if (response.status === 403) {
    throw new AppError('Access to this GitHub resource is forbidden.', 403, 'GITHUB_FORBIDDEN');
  }

  throw new AppError(`GitHub API returned unexpected status ${response.status}.`, 502, 'GITHUB_API_ERROR');
}

export async function fetchRepositoryMetadata(owner, repo) {
  const data = await githubFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);

  if (data.private) {
    throw new AppError('Private repositories are not supported.', 403, 'PRIVATE_REPO');
  }

  if (typeof data.size === 'number' && data.size > env.limits.maxRepoSizeKb) {
    throw new AppError(
      `Repository is too large (${Math.round(data.size / 1024)} MB). Maximum allowed size is ${Math.round(
        env.limits.maxRepoSizeKb / 1024
      )} MB.`,
      422,
      'REPO_TOO_LARGE'
    );
  }

  return {
    owner: data.owner?.login || owner,
    repositoryName: data.name || repo,
    repositoryUrl: data.html_url || `https://github.com/${owner}/${repo}`,
    defaultBranch: data.default_branch || 'main',
    description: data.description || '',
    stars: data.stargazers_count || 0,
    forks: data.forks_count || 0,
    openIssues: data.open_issues_count || 0,
    license: data.license?.spdx_id || data.license?.name || '',
    sizeKb: data.size || 0,
    primaryLanguage: data.language || 'Unknown',
  };
}

export async function fetchRepositoryLanguages(owner, repo) {
  const raw = await githubFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`);
  const entries = Object.entries(raw || {});
  const totalBytes = entries.reduce((sum, [, bytes]) => sum + bytes, 0);

  if (totalBytes === 0) return [];

  return entries
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: Number(((bytes / totalBytes) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.bytes - a.bytes);
}

export function isIgnoredPath(filePath) {
  const parts = filePath.split('/');
  return parts.some((part) => IGNORED_PATH_SEGMENTS.has(part));
}

export function isBinaryPath(filePath) {
  const lower = filePath.toLowerCase();
  for (const ext of BINARY_EXTENSIONS) {
    if (lower.endsWith(ext)) return true;
  }
  return false;
}

export async function fetchRepositoryTree(owner, repo, branch) {
  let treeData;
  try {
    treeData = await githubFetch(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(
        branch
      )}?recursive=1`
    );
  } catch (err) {
    // Empty repositories return 404 or 409 on git/trees
    if (err.code === 'REPO_NOT_FOUND' || err.code === 'GITHUB_API_ERROR') {
      return { entries: [], fileCount: 0, directoryCount: 0, truncated: false };
    }
    throw err;
  }

  const rawTree = Array.isArray(treeData.tree) ? treeData.tree : [];
  const filtered = rawTree.filter((item) => item.path && !isIgnoredPath(item.path));

  let fileCount = 0;
  let directoryCount = 0;
  for (const item of filtered) {
    if (item.type === 'blob') fileCount += 1;
    else if (item.type === 'tree') directoryCount += 1;
  }

  const maxEntries = env.limits.maxTreeEntries;
  const truncated = Boolean(treeData.truncated) || filtered.length > maxEntries;
  const entries = filtered.slice(0, maxEntries).map((item) => ({
    path: item.path,
    type: item.type === 'tree' ? 'dir' : 'file',
    size: item.size || 0,
  }));

  return { entries, fileCount, directoryCount, truncated };
}

export async function fetchFileContent(owner, repo, filePath, branch) {
  if (isBinaryPath(filePath)) return null;

  const encodedPath = filePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const query = branch ? `?ref=${encodeURIComponent(branch)}` : '';
  const data = await githubFetch(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}${query}`
  );

  if (!data || data.type !== 'file' || !data.content) {
    return null;
  }

  if (typeof data.size === 'number' && data.size > env.limits.maxFileBytes * 3) {
    return null;
  }

  const buffer = Buffer.from(data.content, data.encoding === 'base64' ? 'base64' : 'utf8');
  const text = buffer.toString('utf8');

  if (text.includes('\u0000')) {
    return null;
  }

  return text.slice(0, env.limits.maxFileBytes);
}
