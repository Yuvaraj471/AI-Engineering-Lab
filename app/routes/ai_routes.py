import time
from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_ai_service
from app.logger import get_logger
from app.metrics import api_metrics
from app.models import AIRequestLog
from app.rate_limiter import limiter
from app.schemas import AIRequest, AIResponse
from app.security import verify_api_key

router = APIRouter()
logger = get_logger(__name__)


def save_failed_request(
    db: Session,
    ai_request: AIRequest,
    response_time: float,
    status_code: int,
    ai_service_failure: bool = False,
    request_id: str = "",
) -> None:
    """Persist a failed AI request without masking the original error."""
    try:
        database_record = AIRequestLog(
            message=ai_request.message,
            difficulty=ai_request.difficulty,
            topic=None,
            explanation=None,
            key_points=None,
            status="failed",
            response_time=response_time,
            status_code=status_code,
            ai_service_failure=ai_service_failure,
        )

        db.add(database_record)
        db.commit()

        logger.info(
            "Failed AI request saved to PostgreSQL | " "Record ID: %s | Request ID: %s",
            database_record.id,
            request_id,
        )

    except Exception:
        db.rollback()

        logger.exception(
            "Failed to persist failed AI request | Request ID: %s",
            request_id,
        )


@router.post(
    "/ai",
    response_model=AIResponse,
    status_code=200,
    tags=["AI"],
    summary="Generate an AI-powered response",
    description="""
Generate an educational response using Google Gemini.

### Features
- AI-powered content generation.
- Adjustable explanation difficulty.
- Structured JSON responses.
- Automatic PostgreSQL request history storage.
- API key authentication.
- Rate limiting.

### Authentication
Requires a valid API key through the X-API-Key header.

### Rate Limit
Maximum 5 requests per minute per client.

### Request
Provide a message and the desired explanation difficulty.

### Response
Returns the generated topic, explanation, difficulty,
and key points.
""",
    response_description="Successfully generated AI response.",
    responses={
        401: {
            "description": "Missing or invalid API key.",
            "content": {
                "application/json": {
                    "example": {"detail": "Invalid or missing API key"}
                }
            },
        },
        429: {
            "description": "Rate limit exceeded. Maximum 5 requests per minute.",
            "content": {
                "application/json": {"example": {"error": "Rate limit exceeded"}}
            },
        },
        500: {
            "description": "Unexpected internal server error.",
            "content": {
                "application/json": {
                    "example": {"detail": "An unexpected server error occurred"}
                }
            },
        },
        502: {
            "description": "AI service is temporarily unavailable.",
            "content": {
                "application/json": {
                    "example": {"detail": "AI service is temporarily unavailable"}
                }
            },
        },
    },
    openapi_extra={
        "requestBody": {
            "content": {
                "application/json": {
                    "example": {
                        "message": "Explain Python string data types",
                        "difficulty": "Beginner",
                    }
                }
            }
        }
    },
)
@limiter.limit("5/minute")
async def generate_ai_response(
    ai_request: AIRequest,
    request: Request,
    ai_service: Annotated[Callable, Depends(get_ai_service)],
    api_key: Annotated[str, Depends(verify_api_key)],
    db: Annotated[Session, Depends(get_db)],
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    logger.info(
        "AI API request received | Request ID: %s",
        request_id,
    )

    # Step 1: Generate the AI response.
    try:
        ai_response = await ai_service(
            ai_request.message,
            ai_request.difficulty,
        )

    except RuntimeError:
        elapsed_time = time.perf_counter() - start_time

        logger.exception(
            "AI service failed | Request ID: %s",
            request_id,
        )

        save_failed_request(
            db=db,
            ai_request=ai_request,
            response_time=elapsed_time,
            status_code=502,
            ai_service_failure=True,
            request_id=request_id,
        )

        api_metrics.record_request(
            success=False,
            response_time=elapsed_time,
            status_code=502,
            ai_service_failure=True,
        )

        raise HTTPException(
            status_code=502,
            detail="AI service is temporarily unavailable",
        )

    except Exception:
        elapsed_time = time.perf_counter() - start_time

        logger.exception(
            "Unexpected AI generation error | Request ID: %s",
            request_id,
        )

        save_failed_request(
            db=db,
            ai_request=ai_request,
            response_time=elapsed_time,
            status_code=500,
            request_id=request_id,
        )

        api_metrics.record_request(
            success=False,
            response_time=elapsed_time,
            status_code=500,
        )

        raise HTTPException(
            status_code=500,
            detail="An unexpected server error occurred",
        )

    # Step 2: Save the successful request.
    elapsed_time = time.perf_counter() - start_time

    try:
        database_record = AIRequestLog(
            message=ai_request.message,
            difficulty=ai_request.difficulty,
            topic=ai_response.topic,
            explanation=ai_response.explanation,
            key_points=ai_response.key_points,
            status="success",
            response_time=elapsed_time,
            status_code=200,
            ai_service_failure=False,
        )

        db.add(database_record)
        db.commit()

        logger.info(
            "AI request saved to PostgreSQL | " "Record ID: %s | Request ID: %s",
            database_record.id,
            request_id,
        )

    except Exception:
        db.rollback()

        elapsed_time = time.perf_counter() - start_time

        logger.exception(
            "Failed to save successful AI request | Request ID: %s",
            request_id,
        )

        save_failed_request(
            db=db,
            ai_request=ai_request,
            response_time=elapsed_time,
            status_code=500,
            request_id=request_id,
        )

        api_metrics.record_request(
            success=False,
            response_time=elapsed_time,
            status_code=500,
        )

        raise HTTPException(
            status_code=500,
            detail="An unexpected server error occurred",
        )

    # Step 3: Update in-memory metrics.
    api_metrics.record_request(
        success=True,
        response_time=elapsed_time,
        status_code=200,
    )

    logger.info(
        "AI API request completed successfully | Request ID: %s",
        request_id,
    )

    logger.info(
        "Total API response time: %.2f seconds | Request ID: %s",
        elapsed_time,
        request_id,
    )

    return ai_response
