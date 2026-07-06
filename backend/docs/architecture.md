# AtlasIQ Architecture

## Project Vision

AtlasIQ is an Enterprise AI Knowledge Platform.

Users can create Knowledge Bases, upload documents, and chat with their own knowledge using Retrieval-Augmented Generation (RAG).

The system is designed to be scalable, modular, and enterprise-ready.

---

# Architecture

User

↓

Knowledge Base (Collection)

↓

Documents

↓

Chunks

↓

Embeddings

↓

Vector Database (ChromaDB)

↓

Retriever

↓

LLM

↓

Answer

---

# Tech Stack

Backend
- FastAPI
- PostgreSQL
- SQLAlchemy
- Alembic

Authentication
- JWT
- OAuth2
- bcrypt

AI
- Ollama
- Qwen3
- Sentence Transformers
- ChromaDB

Future
- LangChain
- LangGraph
- Redis
- Docker
- React

---

# Database Design

Users

↓

Collections

↓

Documents

↓

Chunks (Future)

↓

Chat Sessions (Future)

---

# Current Features

✅ Authentication

✅ JWT Login

✅ PostgreSQL

✅ Alembic

✅ ChromaDB

✅ PDF Upload

✅ PDF Parsing

✅ Chunking

✅ Embeddings

✅ Semantic Search

✅ Local LLM

---

# Future Features

- Knowledge Base Dashboard
- Multi-file Upload
- Collections
- Metadata Filtering
- Hybrid Search
- Source Citations
- Chat History
- Conversation Memory
- Streaming Responses
- Agentic AI
- LangGraph
- Docker
- Deployment

---

# Folder Structure

backend/

app/

api/

auth/

core/

database/

models/

schemas/

services/

rag/

uploads/

docs/

chroma_db/

---

# Development Roadmap

Phase 1

Authentication

RAG

Knowledge Base

Collections

Documents

Search

Phase 2

Frontend

Dashboard

Knowledge Base Management

Chat UI

Phase 3

Hybrid Search

Redis

Streaming

Conversation Memory

Source Citations

Phase 4

Multi-Agent AI

Planner

Retriever

Research Agent

Verification Agent

LangGraph

Phase 5

Docker

CI/CD

Cloud Deployment

Monitoring