from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AIRequestLog
from app.security import verify_api_key_or_dashboard_session

router = APIRouter()


class AIRequestHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    message: str
    difficulty: str
    topic: str | None
    explanation: str | None
    key_points: list | None
    created_at: datetime


class AIRequestHistoryResponse(BaseModel):
    total_records: int
    skip: int
    limit: int
    has_next: bool
    has_previous: bool
    records: list[AIRequestHistoryItem]


@router.get(
    "/history",
    response_model=AIRequestHistoryResponse,
    tags=["History"],
    summary="Retrieve AI request history",
    description=(
        "Retrieve previously generated AI requests with pagination "
        "and optional filtering by difficulty and topic."
    ),
    responses={
        401: {
            "description": "Missing or invalid API key.",
        },
        422: {
            "description": "Invalid pagination parameters.",
        },
    },
)
def get_ai_history(
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
    difficulty: Annotated[
        str | None,
        Query(
            description=(
                "Filter requests by difficulty level "
                "(Beginner, Intermediate, Advanced)."
            ),
        ),
    ] = None,
    topic: Annotated[
        str | None,
        Query(
            description="Filter requests by topic. Supports partial matching.",
        ),
    ] = None,
    auth: Annotated[
        str,
        Depends(verify_api_key_or_dashboard_session),
    ] = "",
    db: Annotated[Session, Depends(get_db)] = None,
):
    statement = select(AIRequestLog)

    if difficulty:
        statement = statement.where(AIRequestLog.difficulty.ilike(difficulty))

    if topic:
        statement = statement.where(AIRequestLog.topic.ilike(f"%{topic}%"))

    count_statement = select(func.count()).select_from(statement.subquery())

    total_records = db.scalar(count_statement) or 0

    paginated_statement = (
        statement.order_by(
            AIRequestLog.created_at.desc(),
            AIRequestLog.id.desc(),
        )
        .offset(skip)
        .limit(limit)
    )

    records = db.scalars(paginated_statement).all()

    return AIRequestHistoryResponse(
        total_records=total_records,
        skip=skip,
        limit=limit,
        has_next=skip + len(records) < total_records,
        has_previous=skip > 0,
        records=records,
    )
