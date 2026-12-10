# GitLyze — AI-Powered GitHub Repository Analyzer

GitLyze is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) application that analyzes public GitHub repositories and presents their structure, dependencies, architecture visualization (React Flow), code-quality insights, and a context-grounded AI assistant.

## Project Structure

```text
GitLyze/
├── client/                 # React + Vite + Tailwind CSS + React Flow frontend
│   ├── src/
│   │   ├── api/            # Fetch client & endpoint helpers
│   │   ├── components/     # Navbar, ProtectedRoute, FolderTree, ArchitectureGraph, ChatPanel
│   │   ├── context/        # AuthContext (JWT session state)
│   │   └── pages/          # Landing, Register, Login, Dashboard, Analysis, Chat, Settings
│   └── package.json
├── server/                 # Node.js + Express + Mongoose backend
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── middleware/     # JWT auth & error handling
│   │   ├── models/         # User, Analysis, ChatMessage schemas
│   │   ├── routes/         # auth, analysis, chat Express routers
│   │   ├── services/       # GitHub REST client, static analyzer, configurable LLM service
│   │   ├── utils/          # AppError & asyncHandler
│   │   ├── app.js          # Express app factory
│   │   └── index.js        # Server entrypoint
│   ├── tests/              # Integration & unit tests (node:test + supertest + mongodb-memory-server)
│   └── package.json
├── AGENTS.md               # Agent handoff & architecture guide
└── package.json            # Root convenience scripts
```

## Setup & Running Locally

### 1. Prerequisites
- Node.js 20+ (tested on Node 24)
- MongoDB running locally (`mongodb://127.0.0.1:27017/gitlyze`) or a MongoDB Atlas connection string

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy `server/.env.example` to `server/.env`:
```bash
cp server/.env.example server/.env
```
Edit `server/.env`:
- `MONGODB_URI` — your MongoDB connection string
- `JWT_SECRET` — strong random string for signing JWTs
- `GITHUB_TOKEN` *(optional)* — raises GitHub REST API rate limit from 60 to 5,000 requests/hour
- `GEMINI_API_KEY` *(optional)* — enables Gemini-powered architecture insights and conversational codebase chat (or set `LLM_PROVIDER=openai-compatible` with `OPENAI_API_KEY`)

> Note: If no LLM key is provided, GitLyze falls back gracefully to deterministic structural analysis and grounded file-index responses.

### 4. Run Development Servers
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

### 5. Run Tests & Production Build
```bash
npm test
npm run build
```
