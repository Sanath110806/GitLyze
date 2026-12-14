# GitLyze: AI-Powered GitHub Repository Analyzer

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

Hope everyone likes it.
