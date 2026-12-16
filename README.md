<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Courier+New&weight=900&size=14&duration=1800&pause=500&color=FF6B00&center=true&vCenter=true&width=720&lines=YUVARAJ471+PRESENTS...;PRESS+START+%2F%2F+INITIALIZING+AI+ENGINEERING+LAB;3D+RETRO+ARCADE+WORKSPACE+%2B+FASTAPI+CORE;GEMINI+%2B+RAG+%2B+QDRANT+%2B+POSTGRESQL+ONLINE" />

# `AI ENGINEERING LAB`

### `VERSION 1.3.0 // RETRO-ARCADE AI & RAG WORKBENCH`

```text
 █████╗ ██╗    ███████╗███╗   ██╗ ██████╗     ██╗      █████╗ ██████╗
██╔══██╗██║    ██╔════╝████╗  ██║██╔════╝     ██║     ██╔══██╗██╔══██╗
███████║██║    █████╗  ██╔██╗ ██║██║  ███╗    ██║     ███████║██████╔╝
██╔══██║██║    ██╔══╝  ██║╚██╗██║██║   ██║    ██║     ██╔══██║██╔══██╗
██║  ██║██║    ███████╗██║ ╚████║╚██████╔╝    ███████╗██║  ██║██████╔╝
╚═╝  ╚═╝╚═╝    ╚══════╝╚═╝  ╚═══╝ ╚═════╝     ╚══════╝╚═╝  ╚═╝╚═════╝

        [ INSERT COIN • GROUNDED RAG • EVALUATION • TELEMETRY ]
```

<br/>

<img src="docs/assets/arcade-hero.svg" alt="AI Engineering Lab 3D Retro Arcade Workstation & Spinning AI Token" width="100%" />

<br/>

<img src="https://readme-typing-svg.demolab.com?font=Consolas&weight=700&size=14&duration=2200&pause=650&color=FF6B00&center=true&vCenter=true&width=700&lines=STAGE+01+%3A+INGESTING+PDF+%26+TXT+DOCUMENTS...;STAGE+02+%3A+GENERATING+384D+SEMANTIC+EMBEDDINGS...;STAGE+03+%3A+QUERYING+QDRANT+COSINE+INDEX...;STAGE+04+%3A+SYNTHESIZING+GROUNDED+GEMINI+ANSWERS...;STAGE+05+%3A+SCORING+PRECISION%40K+%26+FAITHFULNESS..." />

<br/>

[![Architecture](https://img.shields.io/badge/ARCHITECTURE-111111?style=for-the-badge&logo=diagramsdotnet&logoColor=FF6B00)](docs/architecture.md)
[![Developer](https://img.shields.io/badge/DEVELOPER-FF6B00?style=for-the-badge&logo=github&logoColor=black)](https://github.com/Yuvaraj471)

<br/>

![Python](https://img.shields.io/badge/PYTHON_3.11-FF6B00?style=flat-square&logo=python&logoColor=black)
![FastAPI](https://img.shields.io/badge/FASTAPI_0.168-111111?style=flat-square&logo=fastapi&logoColor=FF6B00)
![React](https://img.shields.io/badge/REACT_19-FF6B00?style=flat-square&logo=react&logoColor=black)
![Gemini](https://img.shields.io/badge/GEMINI_AI-111111?style=flat-square&logo=googlegemini&logoColor=FF6B00)
![Qdrant](https://img.shields.io/badge/QDRANT_VECTOR_DB-FF6B00?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/POSTGRESQL_17-111111?style=flat-square&logo=postgresql&logoColor=FF6B00)
![Docker](https://img.shields.io/badge/DOCKER_COMPOSE-FF6B00?style=flat-square&logo=docker&logoColor=black)
![License](https://img.shields.io/badge/LICENSE_MIT-111111?style=flat-square)

`PLAYER 1: READY` &nbsp; `SYSTEM ID: AEL-1.3.0` &nbsp; `CREDITS: 99` &nbsp; `API: /api/v1`

<br/>

<img src="docs/assets/arcade-coin-divider.svg" alt="Spinning AI Token Divider" width="100%" />

</div>

<div align="center">

### `01 // THE CONCEPT`

**DON'T JUST CALL AN LLM. ENGINEER THE ENTIRE PIPELINE.**

</div>

**AI Engineering Lab** is a full-stack AI engineering portfolio application built with **FastAPI, Google Gemini, Qdrant, PostgreSQL, and React**. Styled as an interactive **retro-arcade AI workstation** (complete with 3D CSS-perspective arcade hardware, spinning AI tokens, and CRT telemetry in the UI), it brings together structured LLM generation, document ingestion, vector similarity search, grounded Retrieval-Augmented Generation (RAG), automated evaluation, authentication, and persistent telemetry.

Instead of treating generative AI as a single stateless prompt, AI Engineering Lab executes a complete end-to-end engineering pipeline:

```text
[ PRESS START ] ──▶ [ INGEST & CHUNK ] ──▶ [ 384-D EMBEDDINGS ] ──▶ [ QDRANT + GEMINI ] ──▶ [ EVAL & METRICS ]
```

> Built as a practical portfolio and learning workbench demonstrating how modern AI backends connect LLMs, vector stores, relational databases, and React frontends.

### Live Demo

Explore AI Engineering Lab: [Open Live Application](https://yuvaraj471.github.io/AI-Engineering-Lab/)

---

<div align="center">

### `02 // SYSTEM CAPABILITIES`

`10 ARCADE MODULES // ONE CONNECTED AI WORKBENCH`

</div>

| SLOT | SYSTEM MODULE | POWER-UP / FUNCTION |
|:---:|:---|:---|
| `01` | **Gemini AI Engine** | Generates difficulty-aware (`Beginner`, `Intermediate`, `Advanced`) structured JSON responses |
| `02` | **Playground & Memory** | Persists multi-turn conversations in PostgreSQL with bounded context windowing |
| `03` | **Document Ingestion** | Extracts text from `.pdf` (`pypdf`) and `.txt` files (up to 10 MB) with SHA-256 hashing |
| `04` | **Text Chunker** | Splits documents into 500-character overlapping chunks (100-char overlap) at sentence boundaries |
| `05` | **Embedding Service** | Generates normalized 384-d vectors locally using `sentence-transformers/all-MiniLM-L6-v2` |
| `06` | **Qdrant Vector Store** | Indexes, updates, lists, and deletes document chunk vectors using Cosine similarity |
| `07` | **RAG Pipeline** | Retrieves relevant chunks (`score_threshold = 0.30`), builds bounded context, and grounds Gemini |
| `08` | **Evaluation Engine** | Measures `Precision@K`, `Recall@K`, `MRR`, plus optional Gemini Relevance & Faithfulness scores |
| `09` | **Analytics & Telemetry** | Logs requests, latency, status codes, and AI failures to PostgreSQL for dashboard charts |
| `10` | **Security & Rate Limiter** | Enforces `X-API-Key`, signed `HttpOnly` session cookies, `slowapi` limits, and `x-request-id` |

---

<div align="center">

### `03 // INSIDE THE AI CORE`

`ANIMATED PIPELINE HUD // STAGE-BY-STAGE EXECUTION`

<br/>

<img src="docs/assets/rag-pipeline-hud.svg" alt="Animated 5-Stage RAG Pipeline HUD" width="100%" />

</div>

#### A. Structured Gemini & Playground Engine

```text
[ USER MESSAGE + DIFFICULTY ]
              |
              v
[ LAST 10 MESSAGES / <= 12,000 CHARS ]
              |
              v
[ GOOGLE GEMINI (google-genai async) ]
              |
              v
[ TYPED JSON: topic, explanation, difficulty, key_points ]
```

- Uses `google-genai` async calls (`client.aio.models.generate_content`) with Pydantic `response_schema=AIResponse`.
- Multi-turn Playground conversations are stored in `playground_conversations` and `playground_messages` with atomic exchange persistence and unique sequential `message_order`.
- Prompt templates (`app/prompts/templates.py`) mark previous conversation messages as untrusted data to reduce prompt-injection risk.

#### B. Document Ingestion & RAG Pipeline

- **Validation & Extraction:** Accepts `.pdf` and `.txt` uploads up to 10 MB, writes temporarily to `uploads/`, extracts text via `pypdf` / UTF-8 decoding, and cleans temporary files in `finally`.
- **Chunking & Embeddings:** Computes a SHA-256 `document_hash`, splits text into 500-character chunks (100-character overlap), and encodes 384-dimensional normalized vectors using `all-MiniLM-L6-v2`.
- **Retrieval & Grounding:** Searches Qdrant with `score_threshold=0.30`, deduplicates retrieved chunks, caps context at `RAG_MAX_CONTEXT_CHUNKS = 5` and `RAG_MAX_CONTEXT_CHARS = 12000`, wraps context inside `<retrieved_context>` prompt rules, and calls Gemini at `temperature=0.2`.

#### C. RAG Evaluation Engine

| METRIC | TYPE | SCOPE |
|:---|:---|:---|
| `Precision@K` | Deterministic | Fraction of top-K retrieved chunks in expected set |
| `Recall@K` | Deterministic | Fraction of expected chunks retrieved in top-K |
| `Mean Reciprocal Rank (MRR)` | Deterministic | Inverse rank (`1/rank`) of first relevant chunk |
| `Answer Relevance` | Optional Gemini Judge | `0.0`–`1.0` relevance score (`include_quality_scores=True`) |
| `Answer Faithfulness` | Optional Gemini Judge | `0.0`–`1.0` context-grounding score (`include_quality_scores=True`) |

---

<div align="center">

<img src="docs/assets/arcade-coin-divider.svg" alt="Spinning AI Token Divider" width="100%" />

### `04 // TESTING & EVALUATION SCOPE`

`VERIFICATION SUITE // HONEST BENCHMARK BOUNDARIES`

</div>

```text
+------------------------------------------------------------------+
|                 TEST & EVALUATION CONFIGURATION                  |
+------------------------------------------------------------------+
|                                                                  |
|   PYTEST MODULES           22 test_*.py suites (unit & routes)   |
|   EVALUATION DATASET       3 benchmark samples (dataset.py)      |
|   TARGET DOCUMENT          test_document.txt (chunk index 0)     |
|   RETRIEVAL METRICS        Precision@K, Recall@K, MRR            |
|   QUALITY JUDGES           Optional Gemini Relevance/Faithfulness|
|                                                                  |
+------------------------------------------------------------------+
```

Run the offline-friendly test suite (most route/pipeline tests mock Gemini & Qdrant and use an in-memory SQLite test database via `tests/conftest.py`):

```powershell
.\.venv\Scripts\Activate.ps1
pytest
```

<sub>**Evaluation disclaimer:** The built-in dataset (`app/rag/evaluation/dataset.py`) contains only **3 benchmark samples** mapped to `tests/sample_documents/test_document.txt`. It verifies basic RAG retrieval and scoring behavior rather than large-scale statistical or real-world performance.</sub>

---

# `05 // SYSTEM BLUEPRINT`

For a deeper technical breakdown, see [Detailed System Architecture](docs/architecture.md).

### 1. Overall System Architecture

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

### 2. RAG Ingestion & Retrieval Flow

```mermaid
flowchart TB
    subgraph Ingest["Document Ingestion (POST /documents/upload)"]
        U["UploadFile (.pdf / .txt <= 10 MB)"] --> T["Temp File in uploads/\n(cleaned in finally)"]
        T --> EX["DocumentService\n(pypdf / UTF-8 text)"]
        EX --> HS["generate_document_hash\n(SHA-256)"]
        EX --> CK["TextChunker\n(500 chars, 100 overlap)"]
        CK --> EM1["EmbeddingService\n(all-MiniLM-L6-v2 -> 384-d)"]
        EM1 --> VS["VectorStoreService.store_chunks\n(delete old doc_id -> upsert PointStruct)"]
        HS --> VS
        VS --> QD[("Qdrant Collection")]
    end

    subgraph Query["RAG Question Answering (POST /rag/ask)"]
        Q["User Question + limit (1..10)"] --> EM2["EmbeddingService\n(query -> 384-d vector)"]
        EM2 --> RET["RetrievalService.search\n(query_points, score_threshold=0.30,\ndeduplicate text)"]
        QD --> RET
        RET --> CB["ContextBuilderService\n(max 5 chunks, 12000 chars)"]
        CB --> PR["build_rag_prompt\n(untrusted retrieved_context XML tags rules)"]
        PR --> RG["generate_rag_response\n(Gemini, temperature=0.2)"]
        RG --> RES["RAGResponse\n(question, answer, sources)"]
    end
```

---

<div align="center">

### `06 // VISUAL WORKSPACE PREVIEW`

`LIVE APPLICATION SCREENSHOTS // EXPLORE THE AI ENGINEERING WORKSPACE`

<br/>

</div>

<table>
  <tr>
    <td align="center" width="50%">
      <strong>01 // Dashboard</strong><br/>
      <img src="docs/screenshots/dashboard.png" alt="AI Engineering Lab Dashboard" width="100%"/>
      <sub>3D arcade dashboard, system metrics and recent activity</sub>
    </td>
    <td align="center" width="50%">
      <strong>02 // AI Playground</strong><br/>
      <img src="docs/screenshots/playground.png" alt="AI Playground" width="100%"/>
      <sub>Gemini-powered multi-turn AI conversations</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>03 // Knowledge Base</strong><br/>
      <img src="docs/screenshots/knowledge-base.png" alt="Knowledge Base" width="100%"/>
      <sub>Document ingestion and vector indexing</sub>
    </td>
    <td align="center" width="50%">
      <strong>04 // RAG Chat</strong><br/>
      <img src="docs/screenshots/rag-chat.png" alt="RAG Chat" width="100%"/>
      <sub>Grounded answers with retrieved document sources</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>05 // Evaluation</strong><br/>
      <img src="docs/screenshots/evaluation.png" alt="RAG Evaluation" width="100%"/>
      <sub>Retrieval metrics and answer quality evaluation</sub>
    </td>
    <td align="center" width="50%">
      <strong>06 // Analytics</strong><br/>
      <img src="docs/screenshots/analytics.png" alt="Analytics Dashboard" width="100%"/>
      <sub>Request history, performance and telemetry</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <strong>07 // Settings & Diagnostics</strong><br/>
      <img src="docs/screenshots/settings.png" alt="Settings and Diagnostics" width="85%"/>
      <br/>
      <sub>Application preferences and system diagnostics</sub>
    </td>
  </tr>
</table>

<div align="center">

`7 SCREENS // ONE CONNECTED AI ENGINEERING WORKBENCH`

</div>

---

<div align="center">

### `07 // COMMAND CENTER`

`SELECT STAGE // THE REACT WORKSPACE MODULES`

</div>

| STAGE | ROUTE | MODULE | PURPOSE |
|:---:|:---|:---|:---|
| `00` | `/login` | Authentication Portal | Password login issuing `HttpOnly` session cookie + 3D Floating Coin |
| `01` | `/` | Dashboard | Interactive 3D Arcade Cabinet, pixel particles, live metrics & activity |
| `02` | `/playground` | AI Playground | Multi-turn Gemini tutor with persistent conversation threads |
| `03` | `/rag` | RAG Chat | Grounded Q&A with chunk similarity scores and source citations |
| `04` | `/knowledge-base` | Knowledge Base | Upload, update (by `document_id`), search, and delete documents |
| `05` | `/evaluation` | Evaluation Runner | Run retrieval + optional Gemini quality benchmarks |
| `06` | `/analytics` | Analytics & History | Metrics overview, status breakdown, and filtered request history |
| `07` | `/settings` | Settings & Diagnostics | CRT scanlines toggle, sidebar mode (Redux), and server health check |

---

<div align="center">

### `08 // API ENDPOINT MATRIX`

`ALL FUNCTIONAL ROUTERS MOUNTED AT ROOT (/) AND /api/v1`

</div>

<details>
<summary><strong>[ EXPAND CONSOLE // VIEW ALL 22 API ENDPOINTS ]</strong></summary>

<br/>

| ENDPOINT | METHOD | AUTH | RATE LIMIT | DESCRIPTION |
|:---|:---:|:---|:---:|:---|
| `/` | `GET` | Public | 10/min | Root welcome response |
| `/health` | `GET` | Public | 10/min | App status, environment, debug & Gemini config flags |
| `/api/v1/status` | `GET` | Public | 10/min | API version (`1.3.0`) and operational status |
| `/metrics` | `GET` | Public | 10/min | Aggregated request, latency, error, and status metrics |
| `/message` | `POST` | Public | 10/min | Echoes message and character count |
| `/auth/login` | `POST` | Password | 5/min | Verifies `DASHBOARD_PASSWORD` and sets `dashboard_session` cookie |
| `/auth/logout` | `POST` | Public | 10/min | Clears `dashboard_session` cookie |
| `/ai` | `POST` | `X-API-Key` | 5/min | Generates structured Gemini response & logs to PostgreSQL |
| `/history` | `GET` | API Key / Cookie | 10/min | Paginated AI request history (`difficulty`, `topic` filters) |
| `/dashboard/activity` | `GET` | Cookie | 10/min | Recent activity feed (`limit` 1–50) |
| `/playground/generate` | `POST` | Cookie | 5/min | Single-turn structured Playground generation |
| `/playground/conversations` | `POST` | Cookie | 5/min | Creates a conversation with initial exchange |
| `/playground/conversations` | `GET` | Cookie | 10/min | Lists conversations for active session fingerprint |
| `/playground/conversations/{id}` | `GET` | Cookie | 10/min | Retrieves full conversation messages |
| `/playground/conversations/{id}/messages` | `POST` | Cookie | 5/min | Sends contextual follow-up message |
| `/playground/conversations/{id}` | `DELETE` | Cookie | 10/min | Deletes a conversation and its messages |
| `/documents` | `GET` | API Key / Cookie | 10/min | Lists indexed documents and chunk counts from Qdrant |
| `/documents/upload` | `POST` | API Key / Cookie | 5/min | Uploads and indexes `.pdf` or `.txt` (max 10 MB) |
| `/documents/{id}` | `DELETE` | API Key / Cookie | 10/min | Deletes all Qdrant vectors for a `document_id` |
| `/rag/ask` | `POST` | API Key / Cookie | 5/min | Runs RAG retrieval + Gemini grounded generation |
| `/evaluation/dataset` | `GET` | API Key / Cookie | 10/min | Returns the 3-sample evaluation benchmark dataset |
| `/evaluation/run` | `POST` | API Key / Cookie | 5/min | Runs retrieval metrics & optional Gemini quality judges |

</details>

---

<div align="center">

### `09 // TECHNOLOGY MATRIX`

</div>

| LAYER | TECHNOLOGIES |
|:---|:---|
| **Frontend** | React 19, Vite 8, Redux Toolkit, React Router 7, Axios, Tailwind CSS v4, Lucide Icons, Recharts, `react-markdown` + `remark-gfm` |
| **Backend** | Python 3.11, FastAPI 0.168, Uvicorn, Pydantic v2 & `pydantic-settings`, SQLAlchemy 2.1 (`psycopg`), `slowapi`, `itsdangerous`, `pypdf` |
| **AI / ML** | Google GenAI SDK (`google-genai`), `sentence-transformers` (`all-MiniLM-L6-v2`), PyTorch (CPU), HuggingFace `transformers`, `scikit-learn` |
| **Databases** | PostgreSQL 17 (logs, metrics, Playground conversations), Qdrant (384-d Cosine vector store) |
| **Infrastructure & QA** | Docker, Docker Compose, Pytest (22 test modules), Ruff, Black, ESLint |

---

<div align="center">

### `10 // PROJECT DIRECTORY`

</div>

```text
AI-Engineering-Lab/
│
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
│   ├── prompts/templates.py            # Difficulty-aware tutor prompt builder
│   ├── routes/                         # ai_routes, auth_routes, dashboard_routes, history_routes, playground_routes
│   ├── services/                       # gemini_service, dashboard_auth/session, playground_conversation
│   └── rag/
│       ├── routes.py                   # /documents*, /rag/ask
│       ├── services/                   # collection, document, embedding, ingestion, qdrant, retrieval, vector_store, rag_pipeline
│       ├── utils/                      # document_hash, text_chunker, rag_prompt
│       └── evaluation/                 # dataset (3 samples), evaluator, metrics, service, routes
│
├── docs/
│   ├── assets/                         # Animated 3D retro-arcade SVGs for README
│   └── architecture.md                 # Detailed system architecture & data flows
│
├── frontend/
│   ├── src/
│   │   ├── app/                        # Router, lazyPages, Redux store
│   │   ├── components/                 # Layout, UI primitives, 3D (ArcadeMachine, FloatingCoin, PixelParticles)
│   │   ├── features/                   # Auth, Dashboard, Playground, RAG, Knowledge Base, Evaluation, Analytics, Settings
│   │   └── services/                   # Axios client (VITE_API_BASE_URL), auth & dashboard services
│   ├── package.json
│   └── vite.config.js
│
├── scripts/                            # Manual PostgreSQL table & column migration helpers
├── tests/                              # 22 Pytest modules + sample documents
├── .env.example                        # Placeholder-only environment template
├── .gitignore
├── .dockerignore
├── Dockerfile                          # Python 3.11-slim API container
├── docker-compose.yml                  # api (:8001->8000), db (postgres:17-alpine), qdrant
├── requirements.txt                    # Python dependencies
└── README.md
```

---

<div align="center">

<img src="docs/assets/arcade-coin-divider.svg" alt="Spinning AI Token Divider" width="100%" />

### `11 // DEPLOYMENT PROTOCOL`

`INITIALIZE AI ENGINEERING LAB LOCALLY (WINDOWS POWERSHELL)`

</div>

**STEP 01 — Create and activate the Python virtual environment**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**STEP 02 — Configure environment variables from [`.env.example`](.env.example)**

```powershell
Copy-Item .env.example .env
```

Edit `.env` and fill in `GEMINI_API_KEY`, `API_SECRET_KEY`, `DASHBOARD_PASSWORD`, `SESSION_SECRET_KEY`, and `POSTGRES_PASSWORD`. Keep `POSTGRES_HOST=localhost` and `QDRANT_HOST=localhost` for local runs.

<details>
<summary><strong>[ EXPAND ENV // VIEW ALL VARIABLES IN app/config.py ]</strong></summary>

<br/>

| VARIABLE | PURPOSE | DEFAULT / EXAMPLE |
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

</details>

**STEP 03 — Start PostgreSQL and Qdrant via Docker Compose**

```powershell
docker compose up -d db qdrant
```

**STEP 04 — Initialize PostgreSQL tables and the Qdrant collection**

*(Required on fresh volumes because the app does not auto-create tables or collections on startup.)*

```powershell
python -c "from app.database import Base, engine; import app.models; Base.metadata.create_all(bind=engine)"
python -c "from app.rag.services.qdrant_service import qdrant_service; qdrant_service.initialize(); from app.rag.services.collection_service import collection_service; collection_service.client = qdrant_service.client; collection_service.create_collection()"
```

**STEP 05 — Start the FastAPI backend (port `8001`)**

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Interactive API docs (when `APP_ENV` != `production`): `http://127.0.0.1:8001/docs` and `http://127.0.0.1:8001/redoc`

**STEP 06 — Launch the React frontend**

```powershell
cd frontend
npm install
npm run dev
```

- **Dev URL:** `http://localhost:5173` (allowed in FastAPI `CORSMiddleware` alongside `http://127.0.0.1:5173`).
- **API Base URL:** Optional override via `VITE_API_BASE_URL` in `frontend/.env` (no `frontend/.env.example` is required; defaults to `http://localhost:8001` in `frontend/src/services/api.js`).
- **Additional frontend scripts:** `npm run build` (`frontend/dist/`) and `npm run lint`.

**Alternative: Run full backend stack in Docker (`api`, `db`, `qdrant`)**

```powershell
Copy-Item .env.example .env
# Edit .env with your secrets before starting
docker compose up --build -d
docker compose exec api python -c "from app.database import Base, engine; import app.models; Base.metadata.create_all(bind=engine)"
docker compose exec api python -c "from app.rag.services.qdrant_service import qdrant_service; qdrant_service.initialize(); from app.rag.services.collection_service import collection_service; collection_service.client = qdrant_service.client; collection_service.create_collection()"
```

Stop safely without deleting database or vector volumes:

```powershell
docker compose ps
docker compose down
```

#### Boot sequence

```text
[ BOOT SEQUENCE ]

> LOADING PYTHON ENVIRONMENT       [OK]
> LOADING .ENV CONFIGURATION       [CONFIG REQUIRED]
> STARTING POSTGRESQL & QDRANT     [OK]
> INITIALIZING TABLES & COLLECTION [MANUAL INIT]
> STARTING FASTAPI (:8001)         [READY]
> LAUNCHING VITE FRONTEND (:5173)  [READY]

> AI ENGINEERING LAB INITIALIZATION COMPLETE
```

<sub>The boot sequence above illustrates the local setup workflow rather than a live runtime status monitor.</sub>

---

<div align="center">

### `12 // SECURITY PROTOCOL & KNOWN LIMITATIONS`

</div>

**Implemented Security Controls:**
- Secrets loaded via Pydantic `SecretStr` from `.env` (excluded via `.gitignore` and `.dockerignore`).
- Constant-time verification (`secrets.compare_digest`) for `X-API-Key` and `DASHBOARD_PASSWORD`.
- Signed `itsdangerous` session cookies (`HttpOnly`, `SameSite=Lax`, 8-hour TTL).
- `slowapi` rate limiting (`5/minute` on AI, login, upload, RAG, and evaluation endpoints; `10/minute` default).
- Swagger/ReDoc automatically disabled when `APP_ENV=production`.
- Untrusted-data isolation prompts in `templates.py` and `rag_prompt.py`.

**Known Limitations (Portfolio / Learning Scope — Not Production-Ready):**
1. **Local dev security defaults:** `auth_routes.py` sets `secure=False` on cookies; `app/main.py` hardcodes localhost CORS; `GET /metrics` and `POST /message` are unauthenticated; `docker-compose.yml` exposes DB/Qdrant ports without Qdrant API-key auth or TLS.
2. **Manual initialization:** No Alembic migration runner or automatic startup table/collection creation.
3. **Ephemeral Playground ownership:** `session_fingerprint` hashes the per-login `dashboard_session` token, so re-logging in creates a new fingerprint and hides older Playground threads in the UI.
4. **Rate limit vs. Dashboard polling:** Global `10/minute` default can trigger HTTP `429` when navigating while the Dashboard polls 4 endpoints every 30 seconds.
5. **Sync I/O in async routes & cold-start weights:** Qdrant queries, `SentenceTransformer` inference, and `pypdf` parsing run synchronously inside `async def` handlers, and `all-MiniLM-L6-v2` downloads on first call if not cached.
6. **Small evaluation dataset:** `EVALUATION_DATASET` covers 3 sample questions on `test_document.txt`.

**Never commit `.env`, `frontend/.env`, or real API keys to the repository.**

---

<div align="center">

### `13 // DEVELOPMENT ROADMAP`

</div>

| DEVELOPMENT AREA | STATUS |
|:---|:---:|
| FastAPI backend & versioned `/api/v1` API | COMPLETE |
| Structured Gemini AI integration | COMPLETE |
| Multi-turn Playground & PostgreSQL history | COMPLETE |
| PDF/TXT ingestion, chunking & `all-MiniLM-L6-v2` embeddings | COMPLETE |
| Qdrant vector storage & semantic RAG pipeline | COMPLETE |
| RAG retrieval & Gemini quality evaluation | COMPLETE |
| React 19 + Vite 3D retro-arcade dashboard UI | COMPLETE |
| `X-API-Key` & `HttpOnly` cookie authentication | COMPLETE |
| Docker Compose (`api`, `db`, `qdrant`) | COMPLETE |
| Automated Alembic migrations & startup Qdrant init | PLANNED |
| Configurable CORS, `Secure` cookies & Qdrant API key | PLANNED |
| Async offloading & pre-cached embedding weights | PLANNED |
| Persistent user identity & token revocation | PLANNED |
| Expanded RAG evaluation benchmark dataset | PLANNED |
| Reverse proxy (TLS + static frontend serving) | PLANNED |

<sub>Feature implementation demonstrates full-stack AI engineering workflows in a portfolio setting and does not imply production validation.</sub>

---

<div align="center">

### `14 // THE DEVELOPER BEHIND THE SYSTEM`

<img src="https://img.shields.io/badge/DEVELOPER-YUVARAJ_D-FF6B00?style=for-the-badge&logo=github&logoColor=black" />

# YUVARAJ D

`AI & DS STUDENT` • `AI ENTHUSIAST` • `STARTUP FOUNDER`

Building practical AI systems that connect LLMs, vector search, and full-stack software engineering.

<br/>

[![GitHub](https://img.shields.io/badge/GITHUB-Yuvaraj471-111111?style=for-the-badge&logo=github&logoColor=FF6B00)](https://github.com/Yuvaraj471)

[![LinkedIn](https://img.shields.io/badge/LINKEDIN-CONNECT-FF6B00?style=for-the-badge&logo=linkedin&logoColor=black)](https://www.linkedin.com/in/yuvaraj-d-96a105398/)

<br/>

<img src="docs/assets/arcade-footer.svg" alt="AI Engineering Lab Retro Arcade Footer" width="100%" />

### `BUILD. MEASURE. ENGINEER.`

**YUVARAJ.EXE // QUEST IN PROGRESS**

</div>
