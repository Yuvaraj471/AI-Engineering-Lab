import time
from collections.abc import Callable
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_ai_service
from app.logger import get_logger
from app.metrics import api_metrics
from app.models import AIRequestLog, PlaygroundConversation
from app.rate_limiter import limiter
from app.schemas import (
    AIRequest,
    AIResponse,
    ConversationCreateRequest,
    ConversationDetailResponse,
    ConversationMessageRequest,
    ConversationMessageResponse,
    ConversationResponse,
)
from app.services.dashboard_session_service import (
    get_dashboard_session_fingerprint,
    require_dashboard_session,
)
from app.services.playground_conversation_service import (
    add_conversation_exchange,
    create_conversation_with_exchange,
    delete_conversation,
    get_conversation_messages,
    get_owned_conversation,
    get_recent_conversation_context,
    list_conversations,
)

router = APIRouter(
    prefix="/playground",
    tags=["AI Playground"],
)

logger = get_logger(__name__)


def save_failed_playground_request(
    db: Session,
    ai_request: AIRequest,
    response_time: float,
    status_code: int,
    ai_service_failure: bool = False,
    request_id: str = "",
) -> None:
    """Persist a failed Playground request."""
    try:
        record = AIRequestLog(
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

        db.add(record)
        db.commit()

        logger.info(
            "Failed Playground request saved | Record ID: %s | Request ID: %s",
            record.id,
            request_id,
        )

    except Exception:
        db.rollback()
        logger.exception(
            "Failed to persist Playground request | Request ID: %s",
            request_id,
        )


def build_conversation_response(
    db: Session,
    conversation: PlaygroundConversation,
) -> ConversationDetailResponse:
    """Build a conversation response with its stored messages."""
    messages = get_conversation_messages(db, conversation)

    return ConversationDetailResponse(
        id=conversation.id,
        title=conversation.title,
        difficulty=conversation.difficulty,
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
        messages=[
            ConversationMessageResponse(
                id=message.id,
                role=message.role,
                content=message.content,
                created_at=message.created_at,
            )
            for message in messages
        ],
    )


async def generate_conversation_answer(
    message: str,
    difficulty: str,
    history: list[dict[str, str]],
    ai_service: Callable,
) -> AIResponse:
    """Generate an AI response using conversation context."""
    return await ai_service(
        message,
        difficulty,
        conversation_history=history,
    )


@router.post(
    "/generate",
    response_model=AIResponse,
    summary="Generate an AI response in the Playground",
    description=(
        "Generates a structured educational response using Gemini. "
        "Requires an authenticated dashboard session. "
        "Requests are rate-limited to 5 per minute and stored in PostgreSQL."
    ),
)
@limiter.limit("5/minute")
async def generate_playground_response(
    ai_request: AIRequest,
    request: Request,
    authenticated: Annotated[
        bool,
        Depends(require_dashboard_session),
    ],
    ai_service: Annotated[Callable, Depends(get_ai_service)],
    db: Annotated[Session, Depends(get_db)],
):
    start_time = time.perf_counter()
    request_id = request.state.request_id

    logger.info(
        "Playground request received | Request ID: %s",
        request_id,
    )

    try:
        ai_response = await ai_service(
            ai_request.message,
            ai_request.difficulty,
        )

    except RuntimeError:
        elapsed_time = time.perf_counter() - start_time

        logger.exception(
            "Playground AI service failed | Request ID: %s",
            request_id,
        )

        save_failed_playground_request(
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
            "Unexpected Playground error | Request ID: %s",
            request_id,
        )

        save_failed_playground_request(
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

    elapsed_time = time.perf_counter() - start_time

    try:
        record = AIRequestLog(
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

        db.add(record)
        db.commit()

        logger.info(
            "Playground request saved | Record ID: %s | Request ID: %s",
            record.id,
            request_id,
        )

    except Exception:
        db.rollback()

        elapsed_time = time.perf_counter() - start_time

        logger.exception(
            "Failed to save Playground response | Request ID: %s",
            request_id,
        )

        save_failed_playground_request(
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

    api_metrics.record_request(
        success=True,
        response_time=elapsed_time,
        status_code=200,
    )

    logger.info(
        "Playground request completed | Request ID: %s",
        request_id,
    )

    return ai_response


@router.post(
    "/conversations",
    response_model=ConversationDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a Playground conversation",
)
@limiter.limit("5/minute")
async def create_playground_conversation(
    conversation_request: ConversationCreateRequest,
    request: Request,
    session_fingerprint: Annotated[
        str,
        Depends(get_dashboard_session_fingerprint),
    ],
    ai_service: Annotated[Callable, Depends(get_ai_service)],
    db: Annotated[Session, Depends(get_db)],
):
    start_time = time.perf_counter()

    try:
        ai_response = await generate_conversation_answer(
            message=conversation_request.message,
            difficulty=conversation_request.difficulty,
            history=[],
            ai_service=ai_service,
        )

        conversation = create_conversation_with_exchange(
            db=db,
            session_fingerprint=session_fingerprint,
            user_message=conversation_request.message,
            assistant_content=ai_response.model_dump_json(),
            difficulty=conversation_request.difficulty,
        )

    except RuntimeError:
        logger.exception("Conversation creation AI service failed")
        api_metrics.record_request(
            success=False,
            response_time=time.perf_counter() - start_time,
            status_code=502,
            ai_service_failure=True,
        )
        raise HTTPException(
            status_code=502,
            detail="AI service is temporarily unavailable",
        )

    except Exception:
        logger.exception("Conversation creation failed")
        api_metrics.record_request(
            success=False,
            response_time=time.perf_counter() - start_time,
            status_code=500,
        )
        raise HTTPException(
            status_code=500,
            detail="An unexpected server error occurred",
        )

    api_metrics.record_request(
        success=True,
        response_time=time.perf_counter() - start_time,
        status_code=201,
    )

    return build_conversation_response(db, conversation)


@router.get(
    "/conversations",
    response_model=list[ConversationResponse],
    summary="List Playground conversations",
)
async def get_playground_conversations(
    session_fingerprint: Annotated[
        str,
        Depends(get_dashboard_session_fingerprint),
    ],
    db: Annotated[Session, Depends(get_db)],
):
    conversations = list_conversations(
        db=db,
        session_fingerprint=session_fingerprint,
    )

    return [
        ConversationResponse(
            id=conversation.id,
            title=conversation.title,
            difficulty=conversation.difficulty,
            created_at=conversation.created_at,
            updated_at=conversation.updated_at,
        )
        for conversation in conversations
    ]


@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationDetailResponse,
    summary="Get Playground conversation history",
)
async def get_playground_conversation(
    conversation_id: UUID,
    session_fingerprint: Annotated[
        str,
        Depends(get_dashboard_session_fingerprint),
    ],
    db: Annotated[Session, Depends(get_db)],
):
    conversation = get_owned_conversation(
        db=db,
        conversation_id=conversation_id,
        session_fingerprint=session_fingerprint,
    )

    return build_conversation_response(db, conversation)


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=ConversationDetailResponse,
    summary="Send a contextual Playground message",
)
@limiter.limit("5/minute")
async def send_playground_message(
    conversation_id: UUID,
    message_request: ConversationMessageRequest,
    request: Request,
    session_fingerprint: Annotated[
        str,
        Depends(get_dashboard_session_fingerprint),
    ],
    ai_service: Annotated[Callable, Depends(get_ai_service)],
    db: Annotated[Session, Depends(get_db)],
):
    start_time = time.perf_counter()

    conversation = get_owned_conversation(
        db=db,
        conversation_id=conversation_id,
        session_fingerprint=session_fingerprint,
    )

    history = get_recent_conversation_context(
        db=db,
        conversation=conversation,
    )

    try:
        ai_response = await generate_conversation_answer(
            message=message_request.message,
            difficulty=conversation.difficulty,
            history=history,
            ai_service=ai_service,
        )

        add_conversation_exchange(
            db=db,
            conversation=conversation,
            user_message=message_request.message,
            assistant_content=ai_response.model_dump_json(),
        )

    except RuntimeError:
        logger.exception("Contextual Playground AI service failed")
        api_metrics.record_request(
            success=False,
            response_time=time.perf_counter() - start_time,
            status_code=502,
            ai_service_failure=True,
        )
        raise HTTPException(
            status_code=502,
            detail="AI service is temporarily unavailable",
        )

    except Exception:
        logger.exception("Contextual Playground message failed")
        api_metrics.record_request(
            success=False,
            response_time=time.perf_counter() - start_time,
            status_code=500,
        )
        raise HTTPException(
            status_code=500,
            detail="An unexpected server error occurred",
        )

    api_metrics.record_request(
        success=True,
        response_time=time.perf_counter() - start_time,
        status_code=200,
    )

    return build_conversation_response(db, conversation)


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a Playground conversation",
)
async def delete_playground_conversation(
    conversation_id: UUID,
    session_fingerprint: Annotated[
        str,
        Depends(get_dashboard_session_fingerprint),
    ],
    db: Annotated[Session, Depends(get_db)],
):
    conversation = get_owned_conversation(
        db=db,
        conversation_id=conversation_id,
        session_fingerprint=session_fingerprint,
    )

    delete_conversation(
        db=db,
        conversation=conversation,
    )

    return Response(status_code=status.HTTP_204_NO_CONTENT)
