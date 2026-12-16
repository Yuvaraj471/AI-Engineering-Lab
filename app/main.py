from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.exceptions import (
    ApplicationException,
    application_exception_handler,
    global_exception_handler,
)
from app.logger import get_logger
from app.middleware import RequestLoggingMiddleware
from app.models import AIRequestLog
from app.rag.evaluation.routes import router as evaluation_router
from app.rag.routes import router as rag_router
from app.rate_limiter import limiter
from app.routes.ai_routes import router as ai_router
from app.routes.auth_routes import router as auth_router
from app.routes.dashboard_routes import router as dashboard_router
from app.routes.history_routes import router as history_router
from app.routes.playground_routes import router as playground_router
from app.schemas import MessageResponse

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("AI Engineering Lab starting up")
    logger.info("Application environment: %s", settings.APP_ENV)

    yield

    logger.info("AI Engineering Lab shutting down")


app = FastAPI(
    title="AI Engineering Lab API",
    description="""
# AI Engineering Lab

A production-oriented AI backend built with FastAPI and Google Gemini.

## Features

- AI-powered response generation
- AI Playground with dashboard session authentication
- AI request history retrieval
- Dashboard session authentication
- Retrieval-Augmented Generation (RAG)
- PDF and TXT document ingestion
- Semantic search using Qdrant
- Sentence Transformer embeddings
- PostgreSQL persistence
- API key authentication
- Request validation using Pydantic
- Rate limiting
- Structured JSON logging
- Request ID tracking
- Custom exception handling
- Persistent API performance metrics
- Versioned API endpoints

## Authentication

Protected API endpoints require an API key.

Dashboard endpoints use secure session authentication.

## API Versioning

Versioned endpoints are available under /api/v1.

Original routes are maintained for backward compatibility.
""",
    version="1.3.0",
    contact={
        "name": "AI Engineering Lab",
        "url": "https://github.com/Yuvaraj471",
    },
    license_info={
        "name": "MIT",
    },
    debug=settings.DEBUG,
    docs_url="/docs" if settings.APP_ENV != "production" else None,
    redoc_url="/redoc" if settings.APP_ENV != "production" else None,
    openapi_url="/openapi.json" if settings.APP_ENV != "production" else None,
    lifespan=lifespan,
    openapi_tags=[
        {
            "name": "System",
            "description": "Application health and status endpoints.",
        },
        {
            "name": "Monitoring",
            "description": "API performance and monitoring metrics.",
        },
        {
            "name": "Messaging",
            "description": "Basic message processing endpoints.",
        },
        {
            "name": "AI",
            "description": "AI-powered response generation endpoints.",
        },
        {
            "name": "AI Playground",
            "description": "Session-authenticated AI Playground generation.",
        },
        {
            "name": "Authentication",
            "description": "Dashboard login, logout, and session authentication.",
        },
        {
            "name": "Dashboard",
            "description": "Authenticated dashboard activity and analytics.",
        },
        {
            "name": "History",
            "description": "Retrieve previously generated AI requests.",
        },
        {
            "name": "RAG",
            "description": "Document ingestion and retrieval-augmented generation.",
        },
        {
            "name": "Evaluation",
            "description": "RAG retrieval and answer quality evaluation.",
        },
    ],
)


# Rate limiter configuration
app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)

app.add_exception_handler(
    ApplicationException,
    application_exception_handler,
)

app.add_exception_handler(
    Exception,
    global_exception_handler,
)


# Application middleware
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(RequestLoggingMiddleware)


# CORS configuration for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class MessageRequest(BaseModel):
    message: str


@app.get(
    "/",
    tags=["System"],
    summary="Welcome to AI Engineering Lab",
    description="Returns a welcome message confirming that the application is running.",
)
def home():
    return {
        "status": "success",
        "message": "AI Engineering Lab is running!",
    }


@app.get(
    "/health",
    tags=["System"],
    summary="Health check",
    description="Checks the application health and Gemini configuration status.",
)
def health_check():
    return {
        "status": "healthy",
        "application": "AI Engineering Lab",
        "environment": settings.APP_ENV,
        "debug": settings.DEBUG,
        "gemini_configured": bool(settings.GEMINI_API_KEY),
    }


@app.get(
    "/api/v1/status",
    tags=["System"],
    summary="API status",
    description="Returns the current API version and operational status.",
)
def api_status():
    return {
        "status": "success",
        "api_version": "1.3.0",
        "message": "AI Engineering Lab API is running",
    }


@app.get(
    "/metrics",
    tags=["Monitoring"],
    summary="API performance metrics",
    description="Returns persistent request counts, response times, error rates, and status code statistics.",
)
def get_api_metrics(
    db: Annotated[Session, Depends(get_db)],
):
    total_requests = db.scalar(select(func.count(AIRequestLog.id))) or 0

    successful_requests = (
        db.scalar(
            select(func.count(AIRequestLog.id)).where(AIRequestLog.status == "success")
        )
        or 0
    )

    failed_requests = (
        db.scalar(
            select(func.count(AIRequestLog.id)).where(AIRequestLog.status == "failed")
        )
        or 0
    )

    average_response_time = db.scalar(select(func.avg(AIRequestLog.response_time)))

    max_response_time = db.scalar(select(func.max(AIRequestLog.response_time)))

    ai_service_failures = (
        db.scalar(
            select(func.count(AIRequestLog.id)).where(
                AIRequestLog.ai_service_failure.is_(True)
            )
        )
        or 0
    )

    status_code_rows = db.execute(
        select(
            AIRequestLog.status_code,
            func.count(AIRequestLog.id),
        ).group_by(AIRequestLog.status_code)
    ).all()

    status_codes = {str(status_code): count for status_code, count in status_code_rows}

    error_rate = (failed_requests / total_requests) * 100 if total_requests else 0.0

    return {
        "status": "success",
        "metrics": {
            "total_requests": total_requests,
            "successful_requests": successful_requests,
            "failed_requests": failed_requests,
            "average_response_time": round(
                float(average_response_time or 0.0),
                4,
            ),
            "max_response_time": round(
                float(max_response_time or 0.0),
                4,
            ),
            "error_rate_percentage": round(error_rate, 2),
            "ai_service_failures": ai_service_failures,
            "status_codes": status_codes,
        },
    }


@app.post(
    "/message",
    response_model=MessageResponse,
    tags=["Messaging"],
    summary="Process a message",
    description="Processes a message and returns its character count.",
)
def process_message(request: MessageRequest):
    return {
        "status": "success",
        "original_message": request.message,
        "character_count": len(request.message),
    }


# Original routes (backward compatibility)
app.include_router(ai_router)
app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(history_router)
app.include_router(playground_router)
app.include_router(rag_router)
app.include_router(evaluation_router)


# Versioned API routes
app.include_router(
    ai_router,
    prefix="/api/v1",
)

app.include_router(
    auth_router,
    prefix="/api/v1",
)

app.include_router(
    dashboard_router,
    prefix="/api/v1",
)

app.include_router(
    history_router,
    prefix="/api/v1",
)

app.include_router(
    playground_router,
    prefix="/api/v1",
)

app.include_router(
    rag_router,
    prefix="/api/v1",
)

app.include_router(
    evaluation_router,
    prefix="/api/v1",
)
