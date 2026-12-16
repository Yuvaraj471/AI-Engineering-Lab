# AI Engineering Lab

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.168-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Qdrant](https://img.shields.io/badge/Qdrant-Vector%20DB-DC244C?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

A full-stack AI engineering portfolio application built with **FastAPI**, **Google Gemini**, **Qdrant**, **PostgreSQL**, and **React**. It demonstrates end-to-end LLM integration, Retrieval-Augmented Generation (RAG), semantic vector search, retrieval and answer-quality evaluation, persistent request telemetry, and session-protected workspace tooling.

---

## Table of Contents

1. [Project Overview & Problem Solved](#project-overview--problem-solved)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Architecture](#architecture)
5. [Project Structure](#project-structure)
6. [Local Setup (Windows PowerShell)](#local-setup-windows-powershell)
7. [Environment Variables](#environment-variables)
8. [Docker Startup](#docker-startup)
9. [Frontend Development](#frontend-development)
10. [API Documentation & Endpoints](#api-documentation--endpoints)
11. [Testing & RAG Evaluation](#testing--rag-evaluation)
12. [Screenshots](#screenshots)
13. [Known Limitations & Future Improvements](#known-limitations--future-improvements)
14. [Author](#author)

---

## Project Overview & Problem Solved

Building reliable AI applications requires more than calling a model API—it involves grounding answers in private documents, managing conversation state, measuring retrieval quality, enforcing authentication and rate limits, and monitoring errors and latency.

**AI Engineering Lab** brings these core AI engineering building blocks together in one workspace:

- **Structured LLM Generation:** Prompts Google Gemini with difficulty-aware templates (`Beginner`, `Intermediate`, `Advanced`) and enforces typed Pydantic JSON output (`topic`, `explanation`, `difficulty`, `key_points`).
- **Grounded RAG Pipeline:** Ingests PDF and TXT documents, splits them into overlapping chunks, generates local dense embeddings, indexes them in Qdrant, and injects retrieved context into prompt-injection-hardened prompts.
- **Measurable Quality:** Evaluates retrieval (`Precision@K`, `Recall@K`, `MRR`) and optional LLM-as-a-judge scores (`Relevance`, `Faithfulness`) rather than relying on manual spot checks.
- **Full-Stack Observability:** Persists request logs, latency, status codes, and AI failure telemetry in PostgreSQL and visualizes them in a React dashboard.

---

## Key Features

- **Gemini AI Playground:** Multi-turn conversational tutor (`Beginner`, `Intermediate`, `Advanced`) backed by PostgreSQL conversation history (`playground_conversations` and `playground_messages`) with bounded context windowing (`MAX_CONTEXT_MESSAGES = 10`, `MAX_TOTAL_CONTEXT_CHARS = 12000`) and structured Markdown rendering.
- **Retrieval-Augmented Generation (RAG):** Queries Qdrant via semantic similarity search (`score_threshold = 0.30`), assembles bounded context within `RAG_MAX_CONTEXT_CHARS` and `RAG_MAX_CONTEXT_CHUNKS`, and generates grounded answers with source chunk citations and similarity scores.
- **Document Ingestion & Semantic Search:** Extracts text from uploaded `.pdf` (`pypdf`) and `.txt` files (up to 10 MB), computes SHA-256 content hashes, splits text into 500-character chunks with 100-character overlap, and generates 384-dimensional normalized embeddings using `sentence-transformers/all-MiniLM-L6-v2`.
- **Qdrant Vector Database:** Stores chunk vectors and payloads (`document_id`, `document_hash`, `document_name`, `chunk_index`, `text`) using Cosine distance and supports idempotent document updates and deletion by `document_id`.
- **Evaluation Metrics:** Computes retrieval metrics (`Precision@K`, `Recall@K`, `MRR`) and optional Gemini-scored `Answer Relevance` and `Answer Faithfulness` via `/evaluation/dataset` and `/evaluation/run`.
- **Analytics Dashboard:** Displays live backend health, persistent PostgreSQL request metrics (total requests, success/failure counts, average/max latency, error rate, status code distribution), recent activity, and paginated/filterable request history.
- **Knowledge Base:** Web UI for uploading, updating (by `document_id`), searching, and deleting indexed PDF/TXT documents in Qdrant.
- **Authentication & API Security:**
  - Programmatic API access via `X-API-Key` header verified with constant-time `secrets.compare_digest`.
  - Dashboard web access via `POST /auth/login` issuing a signed, `HttpOnly`, `SameSite=Lax` `itsdangerous` session cookie (`dashboard_session`, 8-hour TTL).
  - Rate limiting via `slowapi` (`5/minute` on AI, login, upload, RAG, and evaluation endpoints; `10/minute` default).
  - Request ID tracking (`x-request-id`), structured JSON logging, and Swagger/ReDoc automatically disabled when `APP_ENV=production`.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Redux Toolkit, React Router 7, Axios, Tailwind CSS v4, Lucide Icons, Recharts, `react-markdown` + `remark-gfm` |
| **Backend** | Python 3.11, FastAPI 0.168, Uvicorn, Pydantic v2 & `pydantic-settings`, SQLAlchemy 2.1 (`psycopg`), `slowapi`, `itsdangerous`, `pypdf` |
| **AI / ML** | Google GenAI SDK (`google-genai`, Gemini API), `sentence-transformers` (`all-MiniLM-L6-v2`), PyTorch (CPU), HuggingFace `transformers`, `scikit-learn` |
| **Databases** | PostgreSQL 17 (relational persistence for logs, metrics, and Playground conversations), Qdrant (384-d Cosine vector storage) |
| **Infrastructure & Tooling** | Docker, Docker Compose, Pytest, Ruff, Black, ESLint |

---

## Architecture

For a deeper technical breakdown, see [Detailed System Architecture](docs/architecture.md).

```mermaid
flowchart LR
    User["Browser / API Client"] -->|HTTP / Cookie or X-API-Key| API["FastAPI Backend (:8000 / host :8001)"]
    UI["React + Vite Frontend (:5173)"] -->|Axios withCredentials| API

    subgraph Backend["FastAPI Application"]
        Auth["Auth & Security\n(API Key / Signed Cookie / SlowAPI)"]
        Playground["Playground & History\nRoutes"]
        RAG["RAG, Knowledge Base &\nEvaluation Routes"]
        Metrics["Middleware, Logging\n& Metrics"]
    end

    API --> Backend

    Playground -->|SQLAlchemy| PG["PostgreSQL 17\n(ai_request_logs, playground_*)"]
    Metrics -->|SQLAlchemy| PG

    RAG -->|384-d Embeddings\nall-MiniLM-L6-v2| Qdrant["Qdrant Vector DB\n(:6333 / :6334)"]
    Playground -->|Structured JSON| Gemini["Google Gemini API\n(google-genai)"]
    RAG -->|RAG & Eval Prompts| Gemini
```

---

## Project Structure

```text
AI-Engineering-Lab/
├── app/
│   ├── main.py                         # FastAPI app, middleware, CORS, /health, /metrics, routers
│   ├── config.py                       # Pydantic Settings & environment validation
│   ├── database.py                     # SQLAlchemy engine & session dependency
│   ├── models.py                       # AIRequestLog, PlaygroundConversation, PlaygroundMessage
│   ├── schemas.py                      # Request/response Pydantic schemas
│   ├── security.py                     # X-API-Key & dashboard_session verification
│   ├── rate_limiter.py                 # slowapi limiter configuration
│   ├── middleware.py                   # RequestLoggingMiddleware & x-request-id injection
│   ├── exceptions.py                   # Application & global exception handlers
│   ├── logger.py                       # JSON formatter (console + rotating file handler)
│   ├── metrics.py                      # Thread-safe in-memory metrics helper
│   ├── prompts/
│   │   └── templates.py                # Difficulty-aware tutor prompt builder
│   ├── routes/
│   │   ├── ai_routes.py                # POST /ai
│   │   ├── auth_routes.py              # POST /auth/login, POST /auth/logout
│   │   ├── dashboard_routes.py         # GET /dashboard/activity
│   │   ├── history_routes.py           # GET /history
│   │   └── playground_routes.py        # /playground/generate & /playground/conversations/*
│   ├── services/
│   │   ├── gemini_service.py           # Async Gemini client for structured AI responses
│   │   ├── dashboard_auth_service.py   # Password verification & timed session tokens
│   │   ├── dashboard_session_service.py# Cookie validation & session fingerprinting
│   │   └── playground_conversation_service.py
│   └── rag/
│       ├── routes.py                   # /documents, /documents/upload, /documents/{id}, /rag/ask
│       ├── services/
│       │   ├── collection_service.py   # Qdrant collection creation & check
│       │   ├── document_service.py     # PDF & TXT text extraction
│       │   ├── embedding_service.py    # all-MiniLM-L6-v2 embedding generation
│       │   ├── ingestion_service.py    # Extract -> hash -> chunk -> embed -> store
│       │   ├── qdrant_service.py       # QdrantClient wrapper
│       │   ├── retrieval_service.py    # Semantic search & deduplication
│       │   ├── context_builder_service.py
│       │   ├── vector_store_service.py # Upsert, delete, and list documents in Qdrant
│       │   ├── rag_gemini_service.py   # Async Gemini calls for RAG & evaluation
│       │   └── rag_pipeline.py         # End-to-end RAG orchestration
│       ├── utils/
│       │   ├── document_hash.py        # SHA-256 document hashing
│       │   ├── text_chunker.py         # Sentence-boundary-aware text chunker
│       │   └── rag_prompt.py           # Prompt-injection-aware RAG prompt builder
│       └── evaluation/
│           ├── dataset.py              # 3-sample benchmark dataset
│           ├── evaluator.py            # Gemini relevance & faithfulness judges
│           ├── metrics.py              # Precision@K, Recall@K, MRR
│           ├── service.py              # Evaluation runner & summary aggregation
│           └── routes.py               # GET /evaluation/dataset, POST /evaluation/run
├── frontend/
│   ├── src/
│   │   ├── app/                        # Router, lazy pages, Redux store
│   │   ├── components/                 # Layout, UI primitives, 3D visuals
│   │   ├── features/                   # Auth, Dashboard, Playground, RAG, Knowledge Base, Evaluation, Analytics, Settings
│   │   └── services/                   # Axios client (VITE_API_BASE_URL), auth & dashboard services
│   ├── package.json
│   └── vite.config.js
├── scripts/                            # Manual PostgreSQL table & column migration helpers
├── tests/                              # Pytest suite (22 test modules + sample documents)
├── .env.example                        # Environment variable template (placeholders only)
├── Dockerfile                          # Python 3.11-slim API container
├── docker-compose.yml                  # api (:8001->8000), db (postgres:17-alpine), qdrant
└── requirements.txt                    # Python dependencies
```

---

## Local Setup (Windows PowerShell)

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm (for the React frontend)
- Docker Desktop (to run PostgreSQL 17 and Qdrant locally)
- A Google Gemini API key

### 1. Create and Activate the Python Virtual Environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. Configure Environment Variables

```powershell
Copy-Item .env.example .env
```

Edit `.env` and fill in your `GEMINI_API_KEY`, `API_SECRET_KEY`, `DASHBOARD_PASSWORD`, `SESSION_SECRET_KEY`, and `POSTGRES_PASSWORD`. Keep `POSTGRES_HOST=localhost` and `QDRANT_HOST=localhost` for local development.

### 3. Start PostgreSQL and Qdrant

```powershell
docker compose up -d db qdrant
```

### 4. Initialize Database Tables and Qdrant Collection

The application does not auto-create tables or the Qdrant collection on startup. Initialize them before sending API requests:

```powershell
python -c "from app.database import Base, engine; import app.models; Base.metadata.create_all(bind=engine)"
python -c "from app.rag.services.qdrant_service import qdrant_service; qdrant_service.initialize(); from app.rag.services.collection_service import collection_service; collection_service.client = qdrant_service.client; collection_service.create_collection()"
```

### 5. Start the FastAPI Backend

The frontend defaults to `http://localhost:8001` (`VITE_API_BASE_URL`), so run Uvicorn on port `8001`:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Once running, interactive API docs are available (when `APP_ENV` is not `production`) at:
- Swagger UI: `http://127.0.0.1:8001/docs`
- ReDoc: `http://127.0.0.1:8001/redoc`

---

## Environment Variables

All configuration is loaded via `app/config.py` (`pydantic-settings`) from `.env`. See [`.env.example`](.env.example) for the full template:

| Variable | Purpose | Default / Example |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key | *Required* |
| `GEMINI_MODEL` | Gemini model identifier | `gemini-3.5-flash-lite` |
| `API_SECRET_KEY` | Secret for `X-API-Key` endpoint auth | *Required* |
| `DASHBOARD_PASSWORD` | Password for `POST /auth/login` | *Required* |
| `SESSION_SECRET_KEY` | Signing key for `dashboard_session` cookies | *Required* |
| `POSTGRES_DB` | PostgreSQL database name | `ai_engineering_lab` |
| `POSTGRES_USER` | PostgreSQL user | `aiuser` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `development-only` (set in `.env`) |
| `POSTGRES_HOST` | PostgreSQL host (`localhost` locally, `db` in Compose) | `localhost` |
| `POSTGRES_PORT` | PostgreSQL port | `5432` |
| `QDRANT_HOST` | Qdrant host (`localhost` locally, `qdrant` in Compose) | `localhost` |
| `QDRANT_PORT` | Qdrant REST port | `6333` |
| `QDRANT_COLLECTION` | Qdrant collection name | `ai_engineering_documents` |
| `RAG_MAX_CONTEXT_CHARS` | Max total context characters sent to Gemini | `12000` |
| `RAG_MAX_CONTEXT_CHUNKS` | Max retrieved chunks per RAG prompt | `5` |
| `APP_ENV` | `development`, `testing`, or `production` | `development` |
| `DEBUG` | FastAPI debug flag | `False` |
| `LOG_LEVEL` | `DEBUG`, `INFO`, `WARNING`, `ERROR`, or `CRITICAL` | `INFO` |

---

## Docker Startup

`docker-compose.yml` defines three services: `api` (mapped to host port `8001`), `db` (`postgres:17-alpine` on `5432`), and `qdrant` (`qdrant/qdrant:latest` on `6333`/`6334`), with persistent volumes `postgres_data` and `qdrant_data`.

```powershell
Copy-Item .env.example .env
# Edit .env with your secrets before starting
docker compose up --build -d
```

Initialize PostgreSQL tables and the Qdrant collection inside the running `api` container on first startup:

```powershell
docker compose exec api python -c "from app.database import Base, engine; import app.models; Base.metadata.create_all(bind=engine)"
docker compose exec api python -c "from app.rag.services.qdrant_service import qdrant_service; qdrant_service.initialize(); from app.rag.services.collection_service import collection_service; collection_service.client = qdrant_service.client; collection_service.create_collection()"
```

Check container status and stop safely (without `-v`, preserving database and vector volumes):

```powershell
docker compose ps
docker compose down
```

> **Note:** `docker-compose.yml` serves only the backend API and databases; run the React frontend separately via Vite (see below).

---

## Frontend Development

```powershell
cd frontend
npm install
npm run dev
```

- **Dev URL:** `http://localhost:5173` (pre-configured in FastAPI `CORSMiddleware` alongside `http://127.0.0.1:5173`).
- **API Base URL:** Optional override via `VITE_API_BASE_URL` in `frontend/.env` (no `frontend/.env.example` is required; defaults to `http://localhost:8001` in `frontend/src/services/api.js`).
- **Other scripts:**
  - `npm run build` — Builds production bundle into `frontend/dist/`
  - `npm run lint` — Runs ESLint

---

## API Documentation & Endpoints

All functional routers are mounted both at root (`/`) and under `/api/v1` (e.g., `/api/v1/ai`, `/api/v1/rag/ask`).

| Endpoint | Method | Auth | Rate Limit | Description |
|---|---|---|---|---|
| `/` | `GET` | Public | 10/min | Root welcome response |
| `/health` | `GET` | Public | 10/min | App status, environment, debug & Gemini config flags |
| `/api/v1/status` | `GET` | Public | 10/min | API version (`1.3.0`) and operational status |
| `/metrics` | `GET` | Public | 10/min | Aggregated request, latency, error, and status metrics from PostgreSQL |
| `/message` | `POST` | Public | 10/min | Echoes message and character count |
| `/auth/login` | `POST` | Password | 5/min | Verifies `DASHBOARD_PASSWORD` and sets `dashboard_session` cookie |
| `/auth/logout` | `POST` | Public | 10/min | Clears `dashboard_session` cookie |
| `/ai` | `POST` | `X-API-Key` | 5/min | Generates structured Gemini response & logs to PostgreSQL |
| `/history` | `GET` | API Key or Cookie | 10/min | Paginated AI request history with `difficulty` and `topic` filters |
| `/dashboard/activity` | `GET` | Cookie | 10/min | Recent activity feed (`limit` 1–50) |
| `/playground/generate` | `POST` | Cookie | 5/min | Single-turn structured Playground generation |
| `/playground/conversations` | `POST` | Cookie | 5/min | Creates a conversation with initial exchange |
| `/playground/conversations` | `GET` | Cookie | 10/min | Lists conversations for the current session fingerprint |
| `/playground/conversations/{id}` | `GET` | Cookie | 10/min | Retrieves full conversation messages |
| `/playground/conversations/{id}/messages` | `POST` | Cookie | 5/min | Sends a contextual follow-up message |
| `/playground/conversations/{id}` | `DELETE` | Cookie | 10/min | Deletes a conversation and its messages |
| `/documents` | `GET` | API Key or Cookie | 10/min | Lists indexed documents and chunk counts from Qdrant |
| `/documents/upload` | `POST` | API Key or Cookie | 5/min | Uploads and indexes a `.pdf` or `.txt` file (max 10 MB) |
| `/documents/{id}` | `DELETE` | API Key or Cookie | 10/min | Deletes all Qdrant vectors for a `document_id` |
| `/rag/ask` | `POST` | API Key or Cookie | 5/min | Runs RAG retrieval + Gemini grounded generation |
| `/evaluation/dataset` | `GET` | API Key or Cookie | 10/min | Returns the 3-sample evaluation benchmark dataset |
| `/evaluation/run` | `POST` | API Key or Cookie | 5/min | Runs retrieval metrics & optional Gemini quality evaluation |

---

## Testing & Evaluation Results

### Automated Test Suite

The `tests/` directory contains **22 Pytest modules** covering configuration, security (`verify_api_key`, dual auth, expired cookies), logging, rate limiting, metrics, history pagination, Playground conversations, PDF/TXT text chunking, context building, Qdrant vector storage, RAG pipeline orchestration, and evaluation metrics/routes.

Run the test suite locally:

```powershell
.\.venv\Scripts\Activate.ps1
pytest
```

> Most unit and route tests mock external Gemini and Qdrant calls or use an in-memory SQLite database (`tests/conftest.py`) so they can run offline without live API quotas.

### RAG Evaluation Methodology (3 Benchmark Samples)

The built-in evaluation pipeline (`app/rag/evaluation/`) is a **small-scale demonstration benchmark**, not a large-scale statistical benchmark:

- **Dataset size:** [`app/rag/evaluation/dataset.py`](app/rag/evaluation/dataset.py) defines **exactly 3 benchmark samples**, each mapped to expected chunk `("test_document.txt", 0)` (corresponding to `tests/sample_documents/test_document.txt`).
- **Retrieval metrics:** `Precision@K`, `Recall@K`, and `Mean Reciprocal Rank (MRR)` computed deterministically against expected `(document_name, chunk_index)` pairs.
- **Optional LLM quality metrics:** When `include_quality_scores=True`, Gemini acts as an automated judge to score **Answer Relevance** (`0.0`–`1.0`) and **Answer Faithfulness** (`0.0`–`1.0`) against the retrieved context.
- Because evaluation uses only **3 sample questions** over a single sample document, scores indicate basic pipeline correctness rather than broad domain generalization.

---

## Screenshots

> **Note:** Screenshots are placeholders—capture and add images from your local running UI under a `docs/screenshots/` folder before publishing if desired.

| View | Placeholder |
|---|---|
| **Login & Session Gate** | `![Login Screen](docs/screenshots/login-placeholder.png)` |
| **Dashboard & Live Metrics** | `![Dashboard](docs/screenshots/dashboard-placeholder.png)` |
| **AI Playground (Multi-Turn)** | `![Playground](docs/screenshots/playground-placeholder.png)` |
| **Knowledge Base & RAG Chat** | `![RAG Chat](docs/screenshots/rag-chat-placeholder.png)` |
| **RAG Evaluation Runner** | `![Evaluation](docs/screenshots/evaluation-placeholder.png)` |
| **Analytics & Request History** | `![Analytics](docs/screenshots/analytics-placeholder.png)` |

---

## Known Limitations & Future Improvements

This repository is designed as a **learning and portfolio project** and is **not production-ready** as-is. Key limitations observed in the codebase include:

1. **Security & Deployment Hardening Needed:**
   - Session cookies set `secure=False` in `app/routes/auth_routes.py` for local HTTP development.
   - `CORSMiddleware` in `app/main.py` hardcodes `http://localhost:5173` and `http://127.0.0.1:5173`.
   - `GET /metrics` and `POST /message` are unauthenticated, and `docker-compose.yml` exposes PostgreSQL (`5432`) and Qdrant (`6333`/`6334`) ports without Qdrant API-key auth or a TLS reverse proxy.
2. **Manual Schema & Collection Initialization:**
   - No Alembic migration runner or startup `create_all()` / Qdrant `create_collection()` hook runs automatically on boot.
3. **Ephemeral Playground Ownership:**
   - `get_dashboard_session_fingerprint` hashes the per-login `dashboard_session` cookie token, so logging out or letting the 8-hour cookie expire creates a new fingerprint and hides earlier Playground conversations in the UI.
4. **Rate Limiting vs. Dashboard Polling:**
   - `SlowAPIMiddleware` applies a global `10 per minute` default limit across all endpoints, while the Dashboard polls 4 endpoints every 30 seconds (8 req/min), so rapid tab switching can trigger HTTP `429`.
5. **Sync I/O in Async Routes & Model Cold-Start:**
   - Qdrant queries, `SentenceTransformer` CPU inference, and `pypdf` parsing run synchronously inside `async def` routes, and `all-MiniLM-L6-v2` downloads on first embedding call if not cached.
6. **Small Evaluation Benchmark:**
   - Expanding `EVALUATION_DATASET` beyond the 3 current samples and adding persisted evaluation history would make quality tracking more robust.

---

## Author

**Yuva Raj**
- GitHub: [@Yuvaraj471](https://github.com/Yuvaraj471)

*(No LinkedIn profile is listed in the existing project configuration.)*
