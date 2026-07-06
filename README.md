# AtlasIQ

**AtlasIQ** is an enterprise AI knowledge platform. Create knowledge bases, upload documents, and chat with your own data using **Retrieval-Augmented Generation (RAG)** — with source citations, hybrid search, and a modern web UI.

![Tech stack](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Local_LLM-black?style=flat)

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [First-Time Usage](#first-time-usage)
- [Project Structure](#project-structure)
- [Supported File Types](#supported-file-types)
- [API Overview](#api-overview)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [License](#license)

---

## Features

- **User authentication** — JWT-based register/login with protected routes
- **Knowledge bases** — Organize documents into collections
- **Multi-format upload** — PDF, DOCX, XLSX, TXT, MD, CSV, JSON, HTML, RTF
- **RAG pipeline** — Chunking → embeddings → ChromaDB vector store
- **Hybrid search** — Semantic (vector) + BM25 keyword search with optional reranking
- **Streaming chat** — Ask questions grounded in your uploaded documents
- **Source citations** — Answers link back to document pages
- **Document viewer** — Original PDF rendering with outline, sections, and in-document search
- **Chat management** — Rename, delete, auto-generated titles, document linking

---

## Architecture

```
User
  ↓
React Frontend (Vite + TypeScript + Tailwind)
  ↓
FastAPI Backend
  ↓
PostgreSQL (users, collections, documents, chats, messages)
  ↓
Document Upload → Text Extraction → Chunking → Embeddings
  ↓
ChromaDB (vectors) + BM25 indexes (keyword)
  ↓
Hybrid Retriever → Ollama LLM → Streamed Answer + Citations
```

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS, React Router |
| Backend | FastAPI, SQLAlchemy, Alembic, Pydantic |
| Database | PostgreSQL |
| Vector store | ChromaDB (persistent, local) |
| Embeddings | `sentence-transformers/all-MiniLM-L6-v2` |
| LLM | Ollama (default: `qwen3:4b`) |
| Auth | JWT + bcrypt |

---

## Prerequisites

Install these **before** setting up the project:

| Requirement | Version | Notes |
|-------------|---------|-------|
| **Python** | 3.11+ recommended | Backend runtime |
| **Node.js** | 18+ (20+ recommended) | Frontend build tooling |
| **PostgreSQL** | 14+ | Primary database |
| **Ollama** | Latest | Local LLM server |
| **Git** | Any recent version | Clone the repository |

### Install Ollama and pull the default model

1. Download Ollama: [https://ollama.com](https://ollama.com)
2. Pull the default model used by AtlasIQ:

```bash
ollama pull qwen3:4b
```

3. Verify Ollama is running:

```bash
ollama list
curl http://127.0.0.1:11434/api/tags
```

> **Optional:** Use a different model by setting `OLLAMA_MODEL` in your environment (see [Environment Variables](#environment-variables)).

### Create a PostgreSQL database

```sql
CREATE DATABASE atlasiq;
CREATE USER atlasiq_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE atlasiq TO atlasiq_user;
```

On Windows, you can use pgAdmin, or run the above in `psql`.

---

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/VarunK-21/Atlas-IQ.git
cd Atlas-IQ
```

### 2. Backend setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

# Install dependencies (first run may take several minutes)
pip install -r requirements.txt

# Copy environment template and edit values
copy .env.example .env        # Windows
# cp .env.example .env          # macOS / Linux

# Run database migrations
alembic upgrade head

# Start the API server (run from the backend/ directory)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at **http://localhost:8000**  
API docs (Swagger): **http://localhost:8000/docs**

### 3. Frontend setup

Open a **new terminal**:

```bash
cd frontend

npm install

# Copy environment template
copy .env.example .env        # Windows
# cp .env.example .env          # macOS / Linux

npm run dev
```

Frontend will be available at **http://localhost:5173**

### 4. Sign in and use the app

1. Open **http://localhost:5173**
2. Click **Register** and create an account
3. Create a **Knowledge Base**
4. Upload documents to the **Document Library**
5. Open **Chats** and ask questions about your documents

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and update the values:

```env
# App metadata
PROJECT_NAME=AtlasIQ
PROJECT_VERSION=1.0.0
PROJECT_DESCRIPTION=Enterprise AI Knowledge Platform

# PostgreSQL
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=atlasiq
DATABASE_USER=atlasiq_user
DATABASE_PASSWORD=your_secure_password

# JWT
SECRET_KEY=change-this-to-a-long-random-secret-key
ALGORITHM=HS256

# Chat memory limits
CHAT_MEMORY_MAX_MESSAGES=20
CHAT_MEMORY_MAX_CHARS=12000

# Retrieval tuning
RETRIEVAL_TOP_K=3
RETRIEVAL_CANDIDATE_K=10
HYBRID_SEARCH_ENABLED=true
RERANK_ENABLED=true
RERANK_MODEL=cross-encoder/ms-marco-MiniLM-L-6-v2
```

**Optional Ollama overrides** (can be set as system env vars or in `.env` if your shell loads them):

```env
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b
```

> Generate a strong `SECRET_KEY` with:  
> `python -c "import secrets; print(secrets.token_urlsafe(32))"`

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:8000
```

> The frontend **requires** `VITE_API_URL`. Without it, the app will fail to start.

---

## Running the Application

You need **three services** running simultaneously:

| Service | Command | URL |
|---------|---------|-----|
| PostgreSQL | (system service / Docker) | `localhost:5432` |
| Ollama | `ollama serve` (usually auto-starts) | `http://127.0.0.1:11434` |
| Backend | `uvicorn app.main:app --reload` (from `backend/`) | `http://localhost:8000` |
| Frontend | `npm run dev` (from `frontend/`) | `http://localhost:5173` |

### Health check

```bash
curl http://localhost:8000/health
# {"status":"healthy"}
```

### Production build (frontend)

```bash
cd frontend
npm run build
npm run preview
```

Serve the `frontend/dist` folder with any static file host. Point `VITE_API_URL` to your deployed backend URL **at build time**.

---

## First-Time Usage

### Recommended workflow

1. **Register** — Create an account on the login page (email + password)
2. **Dashboard** — Overview of your knowledge bases and conversations
3. **Knowledge Bases** — Create a collection (e.g. "Research Papers", "HR Policies")
4. **Document Library** — Upload files into a knowledge base; ingestion runs automatically
5. **Chats** — Select a knowledge base, ask questions, and review cited sources
6. **Document Viewer** — Click a source or open a document to view the original PDF

### What happens on upload?

1. File is saved to `backend/uploads/`
2. Text is extracted based on file type
3. Content is chunked and embedded
4. Vectors are stored in `backend/chroma_db/`
5. BM25 index is updated in `backend/bm25_indexes/`

> **Important:** Always start the backend from the `backend/` directory so relative paths (`uploads/`, `chroma_db/`, `bm25_indexes/`) resolve correctly.

---

## Project Structure

```
Atlas-IQ/
├── backend/
│   ├── alembic/              # Database migrations
│   ├── app/
│   │   ├── api/routes/       # REST endpoints
│   │   ├── auth/             # JWT, hashing, OAuth2
│   │   ├── core/             # Settings / config
│   │   ├── database/         # SQLAlchemy engine & sessions
│   │   ├── models/           # ORM models
│   │   ├── rag/              # Ingest, retrieval, LLM, embeddings
│   │   ├── schemas/          # Pydantic request/response models
│   │   └── services/         # Business logic
│   ├── docs/                 # Sample reference documents
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/              # Axios client & API calls
│   │   ├── auth/             # Auth context & protected routes
│   │   ├── components/       # UI components
│   │   ├── pages/            # Route pages
│   │   └── hooks/            # Shared React hooks
│   ├── package.json
│   └── .env.example
└── README.md
```

### Local data (not committed to Git)

These folders are created at runtime and listed in `.gitignore`:

- `backend/uploads/` — Uploaded user documents
- `backend/chroma_db/` — ChromaDB vector database
- `backend/bm25_indexes/` — Per-collection BM25 indexes

---

## Supported File Types

| Extension | Type | Notes |
|-----------|------|-------|
| `.pdf` | PDF | Rendered in original PDF viewer |
| `.docx` | Word | Text extraction |
| `.xlsx` | Excel | Sheet/cell extraction |
| `.txt`, `.log` | Plain text | Direct text view |
| `.md`, `.markdown` | Markdown | Rendered as text |
| `.csv` | CSV | Tabular text extraction |
| `.json` | JSON | Structured text extraction |
| `.html`, `.htm` | HTML | Parsed text extraction |
| `.rtf` | RTF | Rich text extraction |

---

## API Overview

Base URL: `http://localhost:8000`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/register` | Create account |
| `POST` | `/auth/login` | Get JWT token (use **email** as `username`) |
| `GET` | `/auth/me` | Current user profile |
| `GET` | `/health` | Health check |
| `GET/POST` | `/collections` | List / create knowledge bases |
| `PATCH` | `/collections/{id}` | Rename knowledge base |
| `GET/POST` | `/documents` | List / upload documents |
| `PATCH` | `/documents/{id}` | Rename document |
| `GET` | `/documents/{id}/content` | Searchable text segments |
| `GET` | `/documents/{id}/file` | Download / preview file |
| `GET/POST` | `/chats` | List / create chats |
| `PATCH/DELETE` | `/chats/{id}` | Rename / delete chat |
| `POST` | `/rag/query` | RAG query (streaming) |

Full interactive docs: **http://localhost:8000/docs**

---

## Troubleshooting

### Backend won't start — missing env vars

```
ValidationError: ... field required
```

**Fix:** Ensure `backend/.env` exists with all required variables. Copy from `backend/.env.example`.

---

### Database connection failed

```
could not connect to server: Connection refused
```

**Fix:**
- Confirm PostgreSQL is running
- Verify `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD`
- Ensure the database and user exist (see [Prerequisites](#prerequisites))

---

### `alembic upgrade head` fails

**Fix:** Run from the `backend/` directory with your virtual environment activated:

```bash
cd backend
alembic upgrade head
```

---

### Frontend shows blank / crashes on load

```
VITE_API_URL is required
```

**Fix:** Create `frontend/.env` with:

```env
VITE_API_URL=http://localhost:8000
```

Restart `npm run dev` after changing env files.

---

### Chat returns errors / no AI response

**Fix:**
1. Confirm Ollama is running: `curl http://127.0.0.1:11434/api/tags`
2. Confirm the model is installed: `ollama pull qwen3:4b`
3. Check backend terminal logs for Ollama connection errors

---

### Upload succeeds but search/chat finds nothing

**Fix:**
- Ensure the backend was started from `backend/` (not the repo root)
- Re-upload the document after fixing the working directory
- Check that `backend/chroma_db/` and `backend/bm25_indexes/` are being created

---

### CORS errors in browser console

The backend allows `http://localhost:5173` and `http://127.0.0.1:5173` by default. If you use a different frontend port or host, update `allow_origins` in `backend/app/main.py`.

---

### First query is very slow

Expected on first run. The backend downloads:
- Sentence-transformers embedding model (`all-MiniLM-L6-v2`)
- Cross-encoder reranker (`cross-encoder/ms-marco-MiniLM-L-6-v2`) if reranking is enabled

Subsequent queries are significantly faster.

---

## Development

### Backend

```bash
cd backend
.\.venv\Scripts\Activate.ps1   # Windows
uvicorn app.main:app --reload
```

Create a new migration after model changes:

```bash
alembic revision --autogenerate -m "describe your change"
alembic upgrade head
```

### Frontend

```bash
cd frontend
npm run dev      # Dev server with hot reload
npm run lint     # ESLint
npm run build    # Production build
```

### Useful URLs during development

| URL | Purpose |
|-----|---------|
| http://localhost:5173 | Frontend app |
| http://localhost:8000/docs | Swagger API docs |
| http://localhost:8000/redoc | ReDoc API docs |

---

## License

This project is currently **UNLICENSED** (private / all rights reserved). Contact the repository owner for usage terms.

---

## Author

**Varun Kumar** — [GitHub @VarunK-21](https://github.com/VarunK-21)

If you run into setup issues, open an issue on the repository with your OS, Python/Node versions, and the error message.
