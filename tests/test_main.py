from contextlib import asynccontextmanager

from fastapi import FastAPI
from pydantic import BaseModel
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.config import settings
from app.exceptions import (
    ApplicationException,
    application_exception_handler,
    global_exception_handler,
)
from app.logger import get_logger
from app.metrics import api_metrics
from app.middleware import RequestLoggingMiddleware
from app.rate_limiter import limiter
from app.routes.ai_routes import router as ai_router
from app.routes.history_routes import router as history_router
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
- AI request history retrieval
- PostgreSQL persistence
- API key authentication
- Request validation using Pydantic
- Rate limiting
- Structured JSON logging
- Request ID tracking
- Custom exception handling
- API performance metrics

## Authentication

Protected endpoints require an API key.

Use the Authorize button and provide your API key in the
X-API-Key field.

## API Versioning

Versioned endpoints are available under `/api/v1`.

Original endpoints are temporarily maintained for backward compatibility.

## Usage

1. Open an endpoint.
2. Click Try it out.
3. Enter the required request data.
4. Add your API key when authentication is required.
5. Click Execute.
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
            "name": "History",
            "description": "Retrieve previously generated AI requests.",
        },
    ],
)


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

app.add_middleware(SlowAPIMiddleware)
app.add_middleware(RequestLoggingMiddleware)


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
    description="Returns request counts, response times, error rates, and status code statistics.",
)
def get_api_metrics():
    return {
        "status": "success",
        "metrics": api_metrics.get_metrics(),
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
app.include_router(history_router)


# Versioned API routes
app.include_router(
    ai_router,
    prefix="/api/v1",
)

app.include_router(
    history_router,
    prefix="/api/v1",
)
