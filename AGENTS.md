# AGENTS.md — GitLyze Handoff & Architecture Guide

> **For the next agent / developer picking up this project:**
> This file summarizes everything currently built, verified, and configured in **GitLyze** so you can continue work immediately without re-discovering the codebase.

---

## 1. Current Project Status
- **Stack**: MERN (`MongoDB` + `Mongoose`, `Express.js`, `React 19` + `Vite` + `Tailwind CSS v4`, `Node.js` ESM).
- **Implemented Features**:
  1. **User Authentication** (`server/src/routes/auth.routes.js`, `server/src/models/User.js`, `server/src/middleware/auth.js`):
     - `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/me`.
     - Passwords hashed with native `bcrypt` (10 salt rounds); `password` has `select: false` on `User` schema.
     - JWT authentication protecting `/api/analysis` and `/api/chat` routes.
  2. **GitHub Repository Analysis** (`server/src/services/githubService.js`, `server/src/services/analyzerService.js`, `server/src/routes/analysis.routes.js`):
     - Strict URL validation (`parseGitHubUrl`) supporting `github.com/owner/repo`, `.git`, etc.
     - Fetches repo metadata, languages, recursive git tree, and up to `MAX_FILES_TO_ANALYZE` (default 18) prioritized manifests/configs/entrypoints/source files.
     - Enforces size/file caps (`MAX_REPO_SIZE_KB`, `MAX_TREE_ENTRIES`, `MAX_FILE_BYTES`) and handles 404/private repos and GitHub 403/429 rate-limit headers cleanly.
     - Parses dependencies from `package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, and `Cargo.toml`.
     - Builds capped hierarchical `folderStructure`, deterministic `codeHealth` signals (`hasReadme`, `hasTests`, `hasLinting`, `hasCiCd`, `hasDocker`, `hasEnvExample`), and React Flow `nodes` + `edges` with inferred relative import edges.
     - Per-user caching on `{ userId, owner, repositoryName }` unless `forceRefresh: true`.
  3. **Configurable LLM Integration** (`server/src/services/llmService.js`):
     - Supports `LLM_PROVIDER=gemini` (`GEMINI_API_KEY`, `GEMINI_MODEL`) and `LLM_PROVIDER=openai-compatible` (`OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`).
     - Automatic fallback to deterministic structural analysis / grounded index responses when no LLM API key is configured or if the provider fails.
  4. **AI Codebase Chat** (`server/src/routes/chat.routes.js`, `server/src/models/ChatMessage.js`):
     - `GET /api/chat/:analysisId`, `POST /api/chat/:analysisId`, `DELETE /api/chat/:analysisId`.
     - Strictly grounded in stored `folderStructure`, `dependencies`, `architecture`, `contextSnippets`, plus opportunistic on-demand GitHub file lookup (up to 2 files matching query tokens).
  5. **Frontend Pages** (`client/src/pages/`):
     - `/` (`LandingPage.jsx`)
     - `/register` (`RegisterPage.jsx`)
     - `/login` (`LoginPage.jsx`)
     - `/dashboard` (`DashboardPage.jsx`) — URL input, cache bypass toggle, recent analysis cards, delete
     - `/analysis/:id` (`AnalysisPage.jsx`) — Overview + Recharts language bar chart + dependencies table, React Flow Architecture Graph (`ArchitectureGraph.jsx`), collapsible FolderTree (`FolderTree.jsx`), Code Quality breakdown, and integrated `ChatPanel.jsx`
     - `/analysis/:id/chat` (`ChatPage.jsx`) — full-height AI Assistant workspace
     - `/settings` (`SettingsPage.jsx`) — profile view, display name & password update, logout

---

## 2. Database Models (`server/src/models/`)
- **`User.js`**: `name`, `email` (unique, lowercase), `password` (bcrypt hash, `select: false`), `createdAt`, `updatedAt`.
- **`Analysis.js`**: `userId` (ref `User`), `repositoryUrl`, `owner`, `repositoryName`, `defaultBranch`, `description`, `stars`, `forks`, `openIssues`, `license`, `sizeKb`, `primaryLanguage`, `languages[]`, `fileCount`, `directoryCount`, `treeTruncated`, `folderStructure`, `dependencies[]`, `architecture { summary, pattern, entryPoints, keyModules, nodes, edges }`, `codeHealth { score, summary, strengths, observations, improvements, metrics }`, `contextSnippets[]` (capped excerpts), `analysisSource`, `llmModelUsed`, `createdAt`, `updatedAt`.
- **`ChatMessage.js`**: `userId`, `analysisId`, `role` (`user` | `assistant`), `message`, `referencedFiles[]`, `createdAt`.

---

## 3. Environment & Runtime Notes
- **Environment files**:
  - `server/.env.example` documents all backend env vars (`PORT`, `MONGODB_URI`, `JWT_SECRET`, `GITHUB_TOKEN`, `LLM_PROVIDER`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, limits). Create `server/.env` before running the server against a real MongoDB instance.
  - `client/.env.example` sets `VITE_API_URL=http://localhost:5000/api` (Vite dev proxy also forwards `/api` to `http://localhost:5000`).
- **Local Machine Caveat**:
  - `mongod` is not installed globally in PATH on this host; either start MongoDB via Docker (`docker run -d -p 27017:27017 mongo:7`) or provide a MongoDB Atlas URI in `server/.env`.
  - Backend automated tests (`npm test`) use `mongodb-memory-server` and mocked GitHub `fetch` so they run without external MongoDB or network access.

---

## 4. Key Commands
```bash
# Install all dependencies
npm run install:all

# Run backend integration tests
npm test

# Build frontend for production
npm run build

# Run dev servers (separate terminals)
npm run dev:server
npm run dev:client
```
