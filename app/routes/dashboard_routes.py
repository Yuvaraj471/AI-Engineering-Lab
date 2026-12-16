from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AIRequestLog
from app.services.dashboard_session_service import require_dashboard_session

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)


class DashboardActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    topic: str | None
    difficulty: str
    created_at: datetime
    status: str = "success"


class DashboardActivityResponse(BaseModel):
    total_records: int
    records: list[DashboardActivityItem]


@router.get(
    "/activity",
    response_model=DashboardActivityResponse,
    summary="Retrieve recent dashboard activity",
)
def get_dashboard_activity(
    authenticated: Annotated[
        bool,
        Depends(require_dashboard_session),
    ],
    db: Annotated[Session, Depends(get_db)],
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
):
    statement = (
        select(AIRequestLog)
        .order_by(
            AIRequestLog.created_at.desc(),
            AIRequestLog.id.desc(),
        )
        .limit(limit)
    )

    records = db.scalars(statement).all()

    return DashboardActivityResponse(
        total_records=len(records),
        records=[
            DashboardActivityItem(
                id=record.id,
                topic=record.topic,
                difficulty=record.difficulty,
                created_at=record.created_at,
                status=record.status,
            )
            for record in records
        ],
    )
