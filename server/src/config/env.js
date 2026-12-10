import dotenv from 'dotenv';

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gitlyze',
  jwtSecret: process.env.JWT_SECRET || 'gitlyze-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  githubToken: process.env.GITHUB_TOKEN || '',
  llmProvider: (process.env.LLM_PROVIDER || 'gemini').toLowerCase(),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  limits: {
    maxRepoSizeKb: parsePositiveInt(process.env.MAX_REPO_SIZE_KB, 150000),
    maxTreeEntries: parsePositiveInt(process.env.MAX_TREE_ENTRIES, 2500),
    maxFilesToAnalyze: parsePositiveInt(process.env.MAX_FILES_TO_ANALYZE, 18),
    maxFileBytes: parsePositiveInt(process.env.MAX_FILE_BYTES, 32000),
  },
};
