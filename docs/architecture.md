# AI Engineering Lab — System Architecture

This document describes the implemented architecture of **AI Engineering Lab** based directly on the project source code and configuration. It is a portfolio and learning project designed to demonstrate full-stack AI engineering workflows rather than a production-hardened deployment.

---

## 1. System Architecture Overview

AI Engineering Lab consists of a **React + Vite** single-page application communicating with a **FastAPI** backend, which coordinates three external systems:

- **Google Gemini API** (`google-genai`) for structured educational responses, RAG answer synthesis, and automated evaluation scoring.
- **PostgreSQL 17** (`SQLAlchemy` + `psycopg`) for relational persistence of AI request logs, performance metrics, and multi-turn Playground conversations.
- **Qdrant** (`qdrant-client`) for storing and querying 384-dimensional normalized document chunk embeddings generated locally by `sentence-transformers/all-MiniLM-L6-v2`.

```mermaid
flowchart TB
    Client["User Browser\n(React SPA :5173)"]
    APIClient["Programmatic Client\n(X-API-Key Header)"]

    Client -->|"HTTP + HttpOnly Cookie\n(CORS + Axios withCredentials)"| API
    APIClient -->|"HTTP + X-API-Key"| API

    subgraph API["FastAPI Backend (app/main.py, :8000 / host :8001)"]
        MW["Middleware Stack\nCORSMiddleware -> RequestLoggingMiddleware -> SlowAPIMiddleware"]
        SEC["Security Layer\napp/security.py & dashboard_session_service.py"]
        R_AI["AI & Playground Routes\n(/ai, /playground/*, /history, /dashboard/*)"]
        R_RAG["RAG & Evaluation Routes\n(/documents/*, /rag/ask, /evaluation/*)"]
        EMB["EmbeddingService\n(all-MiniLM-L6-v2, 384-d)"]
    end

    MW --> SEC
    SEC --> R_AI
    SEC --> R_RAG
    R_RAG --> EMB

    R_AI -->|"SQLAlchemy Session"| PG[("PostgreSQL 17\n:5432")]
    R_AI -->|"google-genai async\nStructured JSON"| GEM["Google Gemini API"]
    R_RAG -->|"qdrant-client\nCosine Vectors + Payloads"| QD[("Qdrant Vector DB\n:6333 / :6334")]
    R_RAG -->|"google-genai async\nRAG & Judge Prompts"| GEM
```

---

## 2. Frontend Architecture

The frontend lives in `frontend/` and is built with **React 19**, **Vite 8**, **Redux Toolkit**, **React Router 7**, **Axios**, and **Tailwind CSS v4**.

### Build & Bundling (`frontend/vite.config.js`)
- Uses `@vitejs/plugin-react` and `@tailwindcss/vite` with an `@` alias mapped to `frontend/src`.
- Configures manual Rolldown code-splitting groups (`vendor-react`, `vendor-charts`, `vendor-markdown`, `vendor-ui`) alongside route-level lazy loading in `frontend/src/app/lazyPages.jsx`.

### State Management (`frontend/src/app/store.js`)
Redux Toolkit manages two slices:
- **`auth` (`frontend/src/features/auth/authSlice.js`):** Tracks `isAuthenticated`, `isLoading`, and `error` (`setAuthenticated`, `setAuthLoading`, `setAuthError`, `logout`, `sessionExpired`).
- **`ui` (`frontend/src/features/settings/uiSlice.js`):** Tracks `sidebarCollapsed` (persisted in `localStorage` under `ai_lab_sidebar_collapsed`), `theme` (`"dark"`), and `scanlinesEnabled`.

### Routing & Layout (`frontend/src/app/router.jsx`)
- Uses `createBrowserRouter` with `Suspense` fallbacks (`RouteLoader`).
- Public route: `/login` (`Login.jsx`).
- Protected shell (`ProtectedRoute.jsx` wrapping `MainLayout.jsx`):
  - `/` (`Dashboard.jsx`)
  - `/playground` (`Playground.jsx`)
  - `/rag` (`RAGChat.jsx`)
  - `/knowledge-base` (`KnowledgeBase.jsx`)
  - `/evaluation` (`Evaluation.jsx`)
  - `/analytics` (`Analytics.jsx`)
  - `/settings` (`Settings.jsx`)

### API Communication & Authentication (`frontend/src/services/`)
- **`frontend/src/services/api.js`:** Creates a shared Axios instance with:
  - `baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8001"`
  - `timeout: 30000` (overridden to `120000` ms in `knowledgeBaseService.js` for uploads and `evaluationService.js` for evaluation runs)
  - `withCredentials: true` so the browser automatically sends the `dashboard_session` cookie.
- **Session Guard & Expiry Handling:**
  - `ProtectedRoute.jsx` verifies the active session on mount by calling `verifyDashboardSession()` (`GET /dashboard/activity?limit=1` in `authService.js`).
  - `frontend/src/main.jsx` registers `setUnauthorizedHandler` on the Axios response interceptor. Whenever a `401` is returned from a dashboard-session endpoint prefix (`/dashboard`, `/playground`, `/documents`, `/rag`, `/evaluation`, `/history`, and their `/api/v1/*` equivalents), Redux dispatches `sessionExpired()` (or `logout()` during initial loading), redirecting the user back to `/login`.
  - Browser code never handles `API_SECRET_KEY`; it authenticates exclusively via the `HttpOnly` session cookie.

---

## 3. Backend Architecture

### FastAPI Application & Routers (`app/main.py`)
`app/main.py` initializes `FastAPI(title="AI Engineering Lab API", version="1.3.0", ...)` with a `lifespan` context manager for startup/shutdown logging. Interactive OpenAPI documentation (`/docs`, `/redoc`, `/openapi.json`) is enabled in development/testing and disabled when `APP_ENV == "production"`.

Every router is mounted twice—at root (`/`) for backward compatibility and under `/api/v1`:
- `app/routes/ai_routes.py` — `POST /ai`
- `app/routes/auth_routes.py` — `POST /auth/login`, `POST /auth/logout`
- `app/routes/dashboard_routes.py` — `GET /dashboard/activity`
- `app/routes/history_routes.py` — `GET /history`
- `app/routes/playground_routes.py` — `POST /playground/generate`, `/playground/conversations*`
- `app/rag/routes.py` — `GET /documents`, `POST /documents/upload`, `DELETE /documents/{document_id}`, `POST /rag/ask`
- `app/rag/evaluation/routes.py` — `GET /evaluation/dataset`, `POST /evaluation/run`

System endpoints defined directly in `app/main.py` include `GET /`, `GET /health`, `GET /api/v1/status`, `GET /metrics`, and `POST /message`.

### Configuration, Schemas & Services
- **Configuration (`app/config.py`):** `Settings(BaseSettings)` reads `.env`, wraps sensitive credentials in `SecretStr` (`GEMINI_API_KEY`, `API_SECRET_KEY`, `DASHBOARD_PASSWORD`, `SESSION_SECRET_KEY`, `POSTGRES_PASSWORD`), and validates `APP_ENV`, `LOG_LEVEL`, ports, and RAG context limits at import time.
- **Schemas (`app/schemas.py` and route-local models):** Enforces input lengths (`message` 3–2000 chars, `question` 3–2000 chars, `limit` 1–10), difficulty regex (`Beginner|Intermediate|Advanced`), and typed responses (`AIResponse`, `RAGResponse`, `DocumentIngestionResponse`, `EvaluationRunResponse`, `ConversationDetailResponse`).
- **Logging (`app/logger.py`):** Formats records as JSON (`JSONFormatter`) with optional extra fields (`request_id`, `duration_seconds`, `document_id`, `deleted_vectors`, `status`) to both stdout (`StreamHandler`) and `logs/app.log` (`RotatingFileHandler`, 1 MB × 5 backups).
- **Exception Handling (`app/exceptions.py`):** Custom handlers for `RateLimitExceeded`, `ApplicationException` (`AIServiceException` -> `502`, `ResourceNotFoundException` -> `404`), and uncaught `Exception` (`global_exception_handler` -> generic `500` JSON with `x-request-id`).

### Middleware Stack
Because Starlette wraps middleware in reverse registration order, incoming HTTP requests pass through:
1. **`CORSMiddleware`:** Allows `http://localhost:5173` and `http://127.0.0.1:5173` with `allow_credentials=True`, `allow_methods=["*"]`, `allow_headers=["*"]`.
2. **`RequestLoggingMiddleware` (`app/middleware.py`):** Assigns a UUID `request_id` to `scope["state"]["request_id"]`, logs incoming/completed requests with elapsed time, and injects the `x-request-id` response header.
3. **`SlowAPIMiddleware` (`app/rate_limiter.py`):** Uses `get_remote_address` with an in-memory limiter (`default_limits=["10 per minute"]`) and per-route `@limiter.limit("5/minute")` overrides on `/auth/login`, `/ai`, `/playground/generate`, `/playground/conversations`, `/playground/conversations/{id}/messages`, `/documents/upload`, `/rag/ask`, and `/evaluation/run`.

### Security & Authentication (`app/security.py`, `app/services/dashboard_*.py`)
- **API Key Auth (`verify_api_key`):** Reads `X-API-Key` via `APIKeyHeader` and compares against `settings.API_SECRET_KEY` using `secrets.compare_digest`. Used by `POST /ai`.
- **Dashboard Session Auth (`dashboard_auth_service.py`, `dashboard_session_service.py`):**
  - `POST /auth/login` verifies `DASHBOARD_PASSWORD` with `secrets.compare_digest` and creates a signed `itsdangerous.URLSafeTimedSerializer` token (`salt="ai-engineering-lab-dashboard-session"`, `SESSION_MAX_AGE = 28800` seconds / 8 hours) containing `{"authenticated": True, "nonce": ...}`.
  - Stored in the `dashboard_session` cookie (`httponly=True`, `secure=False`, `samesite="lax"`, `max_age=28800`, `path="/"`).
  - `get_dashboard_session_fingerprint` derives a SHA-256 HMAC of the current `session_token` keyed with `SESSION_SECRET_KEY` to scope `PlaygroundConversation` ownership to the active session.
- **Dual Auth (`verify_api_key_or_dashboard_session`):** Checks `X-API-Key` first (rejecting immediately if present and invalid) and falls back to the `dashboard_session` cookie. Used by `/history`, `/documents*`, `/rag/ask`, and `/evaluation/*`.

---

## 4. AI Integration (Gemini API & Playground Workflow)

### Gemini Client & Prompting
- **`app/services/gemini_service.py`:** Instantiates `genai.Client(api_key=settings.GEMINI_API_KEY.get_secret_value())` and calls `await client.aio.models.generate_content(...)` using `settings.GEMINI_MODEL` (default `gemini-3.5-flash-lite`).
- Uses `types.GenerateContentConfig(response_mime_type="application/json", response_schema=AIResponse)` so Gemini returns JSON validated directly via `AIResponse.model_validate_json(response.text)`.
- **`app/prompts/templates.py` (`build_prompt`):** Constructs an AI Engineering tutor prompt adjusted to `difficulty` and injects up to the last 10 conversation messages wrapped in instructions treating prior history as untrusted data.

### Playground Conversation Workflow (`app/routes/playground_routes.py` & `app/services/playground_conversation_service.py`)
1. **Create Conversation (`POST /playground/conversations`):**
   - Validates `dashboard_session` and computes `session_fingerprint`.
   - Calls `ai_service` (`generate_response`) with `history=[]`.
   - Calls `create_conversation_with_exchange` to atomically insert a `PlaygroundConversation` (title truncated to first 80 chars) and two `PlaygroundMessage` rows (`message_order=1` for `user`, `message_order=2` for `assistant`, storing `ai_response.model_dump_json()`).
2. **Contextual Follow-Up (`POST /playground/conversations/{conversation_id}/messages`):**
   - Verifies ownership (`get_owned_conversation` checks both `id` and `session_fingerprint`, returning `404` if not matched).
   - Loads recent context via `get_recent_conversation_context`: at most `MAX_CONTEXT_MESSAGES = 10` messages, each capped at `MAX_MESSAGE_CONTEXT_CHARS = 4000`, total capped at `MAX_TOTAL_CONTEXT_CHARS = 12000`.
   - Calls `generate_response` with `conversation_history=history` and atomically appends the new user + assistant pair (`add_conversation_exchange`) with incrementing `message_order` enforced by a database `UniqueConstraint("conversation_id", "message_order")`.
3. **Single-Turn Playground & `/ai`:**
   - `POST /playground/generate` (cookie auth) and `POST /ai` (`X-API-Key` auth) record both successful and failed requests into `ai_request_logs` (`AIRequestLog`) and update `api_metrics`.

---

## 5. RAG Pipeline

The RAG subsystem resides under `app/rag/` and executes two main flows: **Document Ingestion** and **Grounded Question Answering**.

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

### Stage-by-Stage Implementation Details
1. **Upload Validation & Temporary Storage (`app/rag/routes.py`):**
   - Accepts `.pdf` and `.txt` files (`ALLOWED_EXTENSIONS`), streaming in 1 MB chunks up to `MAX_FILE_SIZE = 10 * 1024 * 1024` bytes (`413` if exceeded, `400` if empty).
   - Assigns a new UUID `document_id` or validates a provided UUID for updates, writes to `uploads/`, runs `ingestion_service.ingest_document(...)`, and deletes temporary files in a `finally` block.
2. **Text Extraction (`app/rag/services/document_service.py`):**
   - `.pdf` files are parsed page-by-page with `pypdf.PdfReader`.
   - `.txt` files are read with UTF-8 (`errors="replace"`). Empty extracted text raises `ValueError`.
3. **Document Hashing (`app/rag/utils/document_hash.py`):**
   - Computes a SHA-256 hex digest of the extracted text (`document_hash`).
4. **Text Chunking (`app/rag/utils/text_chunker.py`):**
   - Splits text with `chunk_size=500` and `chunk_overlap=100`, snapping chunk ends to sentence/paragraph boundaries (`\n\n`, `. `, `? `, `! `) when present within the window.
5. **Embeddings (`app/rag/services/embedding_service.py`):**
   - Lazily loads `SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")` on first call and encodes chunks/queries with `normalize_embeddings=True` (384 dimensions).
6. **Vector Storage (`app/rag/services/vector_store_service.py`):**
   - Generates deterministic point IDs via `uuid5(document_uuid, str(chunk_index))`.
   - Checks for existing vectors matching `document_id`; if found, deletes them before upserting `PointStruct` items with payload `{document_id, document_hash, document_name, chunk_index, text}`.
7. **Similarity Retrieval (`app/rag/services/retrieval_service.py`):**
   - Calls `QdrantClient.query_points` with `score_threshold=0.30` and `with_payload=True`.
   - Filters out empty text payloads and deduplicates chunks by normalized (`strip().casefold()`) text.
8. **Context Construction & Prompting (`context_builder_service.py`, `rag_prompt.py`, `rag_gemini_service.py`):**
   - `ContextBuilderService.build_context` enforces `RAG_MAX_CONTEXT_CHUNKS = 5` and `RAG_MAX_CONTEXT_CHARS = 12000`, truncating the final chunk if needed to fit the character budget.
   - `build_rag_prompt` wraps retrieved text in `<retrieved_context>` tags with explicit security rules treating retrieved chunks as untrusted data.
   - `generate_rag_response` invokes `client.aio.models.generate_content` with `temperature=0.2` and returns the plain-text answer alongside source citations (`document_name`, `chunk_index`, `score`). If no relevant chunks are found, `RAGPipeline.ask` skips Gemini and returns a fallback message with `sources: []`.

---

## 6. Evaluation Workflow

Implemented in `app/rag/evaluation/`:

- **Benchmark Dataset (`dataset.py`):** Defines `EVALUATION_DATASET` containing **3 benchmark samples**, each specifying a `question` and expected `relevant_chunks` referencing `("test_document.txt", 0)`. Exposed via `GET /evaluation/dataset`.
- **Execution (`POST /evaluation/run` -> `service.py:run_evaluation`):**
  - Accepts `k` (1–10, default `5`), `include_quality_scores` (default `True`), and optional `sample_indices`.
  - For each selected sample:
    1. Runs `retrieval_service.search(query=question, limit=k)`.
    2. Computes deterministic retrieval metrics (`metrics.py`):
       - **Precision@K:** Fraction of top-`K` retrieved chunks matching `relevant_chunks` (`relevant_count / k`).
       - **Recall@K:** Fraction of expected `relevant_chunks` appearing in the top-`K` results.
       - **Mean Reciprocal Rank (MRR):** `1 / rank` of the first relevant chunk within top `K` (or `0.0`).
    3. If `include_quality_scores` is `True` and chunks were retrieved, builds context, generates an answer via `generate_rag_response`, and runs two Gemini LLM-as-a-judge prompts (`evaluator.py`):
       - `evaluate_answer_relevance(question, answer)` -> float in `[0.0, 1.0]`
       - `evaluate_answer_faithfulness(question, context, answer)` -> float in `[0.0, 1.0]`
    4. Aggregates averages across samples into `EvaluationSummary` (`avg_precision_at_k`, `avg_recall_at_k`, `avg_mrr`, `avg_relevance_score`, `avg_faithfulness_score`) while marking per-sample statuses (`evaluated`, `skipped`, or `unavailable` if a Gemini call fails).

---

## 7. Database Responsibilities: PostgreSQL vs. Qdrant

| Concern | PostgreSQL 17 (`app/models.py`) | Qdrant (`vector_store_service.py`) |
|---|---|---|
| **Role** | Relational transactional state & telemetry | Semantic vector index & chunk payload store |
| **Stored Entities** | `ai_request_logs` (prompts, difficulty, generated topic/explanation/key_points, status, response_time, status_code, ai_service_failure)<br>`playground_conversations` (`id`, `session_fingerprint`, `title`, `difficulty`, timestamps)<br>`playground_messages` (`id`, `conversation_id`, `message_order`, `role`, `content`, `created_at`) | Collection `ai_engineering_documents` (384-d Cosine vectors)<br>Payloads: `document_id`, `document_hash`, `document_name`, `chunk_index`, `text` |
| **Access Pattern** | SQLAlchemy ORM queries: paginated history filtering, metrics aggregation (`GET /metrics`), recent activity (`GET /dashboard/activity`), ordered conversation retrieval | `query_points` similarity search, `count`/`delete` by `document_id` filter, `scroll` across payloads for `GET /documents` |
| **Persistence** | Docker volume `postgres_data:/var/lib/postgresql/data` | Docker volume `qdrant_data:/qdrant/storage` |

---

## 8. Docker Service Architecture

Defined in [`Dockerfile`](../Dockerfile) and [`docker-compose.yml`](../docker-compose.yml):

- **`api` service (`ai-engineering-lab-api`):**
  - Built from `python:3.11-slim`, installs CPU-only `torch==2.15.0` plus `requirements.txt`, creates non-root `appuser`, copies `app/`, and runs `uvicorn app.main:app --host 0.0.0.0 --port 8000`.
  - Exposes port `8000` mapped to host `8001:8000`.
  - Injects `.env` via `env_file` and overrides `POSTGRES_HOST=db`, `QDRANT_HOST=qdrant`, `QDRANT_PORT=6333`.
  - Waits on `db` and `qdrant` via `depends_on` (`condition: service_healthy`) and runs a Python HTTP healthcheck against `http://127.0.0.1:8000/health`.
- **`db` service (`ai-engineering-lab-db`):**
  - `postgres:17-alpine`, configured via `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, port `5432:5432`, volume `postgres_data`, healthcheck via `pg_isready`.
- **`qdrant` service (`ai-engineering-lab-qdrant`):**
  - `qdrant/qdrant:latest`, ports `6333:6333` (REST) and `6334:6334` (gRPC), volume `qdrant_data`, TCP healthcheck on port `6333`.
- **Frontend note:** The React frontend is not containerized in `docker-compose.yml` and runs separately via Vite (`npm run dev` on `:5173`) or static build (`frontend/dist/`).

---

## 9. Important API Request Flows

1. **Dashboard Authentication Flow (`POST /auth/login`):**
   - User submits password in `Login.jsx` -> `authService.loginDashboard` sends `POST /auth/login` with `withCredentials: true`.
   - `auth_routes.dashboard_login` verifies `DASHBOARD_PASSWORD`, generates an `itsdangerous` signed token, and sets the `dashboard_session` `HttpOnly` cookie.
   - `ProtectedRoute.jsx` calls `GET /dashboard/activity?limit=1`; `require_dashboard_session` validates the cookie signature and 8-hour TTL before allowing access to protected routes.

2. **Playground Contextual Chat Flow (`POST /playground/conversations/{id}/messages`):**
   - `Playground.jsx` posts message -> `get_dashboard_session_fingerprint` verifies `dashboard_session` and hashes it to `session_fingerprint`.
   - Route loads owned `PlaygroundConversation` and last 10 messages (up to 12,000 chars) -> calls `gemini_service.generate_response` -> atomically stores user + assistant `PlaygroundMessage` rows in PostgreSQL -> updates `api_metrics` -> returns `ConversationDetailResponse`.

3. **Document Ingestion Flow (`POST /documents/upload`):**
   - `KnowledgeBase.jsx` sends `multipart/form-data` (`file` + optional `document_id`) -> `verify_api_key_or_dashboard_session` authenticates -> `rag/routes.py` validates extension (`.pdf`/`.txt`) and 10 MB size cap while streaming to `uploads/` -> `IngestionService` extracts text, computes SHA-256 hash, chunks text, generates 384-d embeddings, deletes any prior vectors for `document_id`, and upserts points into Qdrant -> temporary file deleted in `finally`.

4. **RAG Question Answering Flow (`POST /rag/ask`):**
   - `RAGChat.jsx` posts `{ question, limit }` -> `RAGPipeline.ask` embeds the question -> `RetrievalService` queries Qdrant (`score_threshold=0.30`) -> `ContextBuilderService` caps at 5 chunks / 12,000 chars -> `build_rag_prompt` builds untrusted-context prompt -> `generate_rag_response` calls Gemini -> returns `RAGResponse` with answer and source scores.

5. **Metrics & Dashboard Polling (`GET /health`, `/api/v1/status`, `/metrics`, `/dashboard/activity`):**
   - `Dashboard.jsx` triggers all four requests on mount and every 30 seconds while the browser tab is visible. `/metrics` aggregates counts, average/max response time, error rate, AI failure count, and status code counts directly from `AIRequestLog` in PostgreSQL.

---

## 10. Current Limitations & Possible Future Improvements

### Current Limitations
- **No automated schema/collection migrations at startup:** PostgreSQL tables (`ai_request_logs`, `playground_*`) and the Qdrant collection (`ai_engineering_documents`) must be created manually; `scripts/` provides ad-hoc migration helpers rather than Alembic revisions.
- **Development security defaults:** `auth_routes.py` hardcodes `secure=False` on cookies; `app/main.py` hardcodes localhost CORS origins; `GET /metrics` and `POST /message` have no authentication; `docker-compose.yml` exposes DB and Qdrant ports without Qdrant API-key auth or a TLS reverse proxy.
- **Session-bound Playground conversations:** `session_fingerprint` is derived from the ephemeral login cookie token, so logging out or exceeding the 8-hour session TTL prevents viewing earlier conversations in the UI.
- **Rate limiting vs. polling:** `SlowAPIMiddleware` enforces a global `10/minute` default across all endpoints, which can conflict with `Dashboard.jsx` polling 4 endpoints every 30 seconds (8 req/min) during active navigation.
- **Blocking sync calls in async routes:** `qdrant_client`, `SentenceTransformer.encode`, `pypdf`, and synchronous SQLAlchemy calls run directly inside `async def` handlers (`app/rag/routes.py`, `app/rag/evaluation/routes.py`, `app/routes/playground_routes.py`).
- **Full-collection scroll for document listing:** `VectorStoreService.list_documents` scrolls every chunk in Qdrant on each `GET /documents` request.
- **Non-atomic document replacement & uncached model:** Updating an existing `document_id` deletes old vectors before upserting new ones, and `all-MiniLM-L6-v2` is downloaded on first inference if not pre-cached.
- **Minimal evaluation benchmark:** `EVALUATION_DATASET` contains only 3 sample questions over a single test document (`test_document.txt`).

### Possible Future Improvements
- Add **Alembic** migrations and automatic Qdrant collection initialization in FastAPI `lifespan`.
- Move `CORS_ORIGINS`, `COOKIE_SECURE`, and `QDRANT_API_KEY` into `Settings` (`app/config.py`) and require auth on `/metrics`.
- Introduce persistent user/workspace IDs (and server-side session revocation) so Playground history persists across logins.
- Offload blocking embedding/PDF/Qdrant operations to `run_in_threadpool` or async clients, pre-cache `all-MiniLM-L6-v2` in the Docker image, and track document metadata in PostgreSQL to avoid full Qdrant scrolls.
- Serve `frontend/dist` behind an Nginx/Caddy reverse proxy in `docker-compose.yml` with SPA routing fallback and HTTPS termination.
- Expand the RAG evaluation dataset and persist historical evaluation runs in PostgreSQL.
