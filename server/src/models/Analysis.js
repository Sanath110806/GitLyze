import mongoose from 'mongoose';

const languageEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    bytes: { type: Number, required: true, default: 0 },
    percentage: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const dependencyEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    version: { type: String, default: '' },
    source: { type: String, default: '' },
    kind: { type: String, enum: ['runtime', 'dev', 'peer', 'tool', 'unknown'], default: 'runtime' },
  },
  { _id: false }
);

const contextSnippetSchema = new mongoose.Schema(
  {
    path: { type: String, required: true },
    role: { type: String, default: 'source' },
    size: { type: Number, default: 0 },
    excerpt: { type: String, required: true },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
      index: true,
    },
    guestId: {
      type: String,
      default: null,
      index: true,
    },
    repositoryUrl: {
      type: String,
      required: true,
      trim: true,
    },
    owner: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    repositoryName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    defaultBranch: {
      type: String,
      default: 'main',
    },
    description: {
      type: String,
      default: '',
    },
    stars: { type: Number, default: 0 },
    forks: { type: Number, default: 0 },
    openIssues: { type: Number, default: 0 },
    license: { type: String, default: '' },
    sizeKb: { type: Number, default: 0 },
    primaryLanguage: {
      type: String,
      default: 'Unknown',
    },
    languages: {
      type: [languageEntrySchema],
      default: [],
    },
    fileCount: {
      type: Number,
      default: 0,
    },
    directoryCount: {
      type: Number,
      default: 0,
    },
    treeTruncated: {
      type: Boolean,
      default: false,
    },
    // Capped hierarchical representation for explorer UI without storing file contents
    folderStructure: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    dependencies: {
      type: [dependencyEntrySchema],
      default: [],
    },
    architecture: {
      summary: { type: String, default: '' },
      pattern: { type: String, default: '' },
      entryPoints: { type: [String], default: [] },
      keyModules: {
        type: [
          new mongoose.Schema(
            {
              path: { type: String, required: true },
              responsibility: { type: String, default: '' },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
      // Graph nodes and edges for React Flow
      nodes: { type: [mongoose.Schema.Types.Mixed], default: [] },
      edges: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    codeHealth: {
      score: { type: Number, min: 0, max: 100, default: 0 },
      summary: { type: String, default: '' },
      strengths: { type: [String], default: [] },
      observations: { type: [String], default: [] },
      improvements: { type: [String], default: [] },
      metrics: {
        hasReadme: { type: Boolean, default: false },
        hasTests: { type: Boolean, default: false },
        hasLinting: { type: Boolean, default: false },
        hasCiCd: { type: Boolean, default: false },
        hasDocker: { type: Boolean, default: false },
        hasEnvExample: { type: Boolean, default: false },
      },
    },
    // Small capped excerpts of key files only, used to ground the AI Chat assistant
    contextSnippets: {
      type: [contextSnippetSchema],
      default: [],
    },
    analysisSource: {
      type: String,
      enum: ['llm', 'heuristic'],
      default: 'heuristic',
    },
    llmModelUsed: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Fast lookup for per-user and guest repo cache
analysisSchema.index({ userId: 1, owner: 1, repositoryName: 1 });
analysisSchema.index({ guestId: 1, owner: 1, repositoryName: 1 });
analysisSchema.index({ userId: 1, createdAt: -1 });

export const Analysis = mongoose.model('Analysis', analysisSchema);
