import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class AIRequestLog(Base):
    __tablename__ = "ai_request_logs"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    difficulty: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    topic: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    explanation: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    key_points: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    # Persistent request monitoring fields
    status: Mapped[str] = mapped_column(
        String(20),
        default="success",
        server_default=text("'success'"),
        nullable=False,
    )

    response_time: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    status_code: Mapped[int] = mapped_column(
        Integer,
        default=200,
        server_default=text("200"),
        nullable=False,
    )

    ai_service_failure: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
    )


class PlaygroundConversation(Base):
    __tablename__ = "playground_conversations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    session_fingerprint: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
        index=True,
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        default="New conversation",
    )

    difficulty: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="Beginner",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )

    messages: Mapped[list["PlaygroundMessage"]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="PlaygroundMessage.message_order",
    )


class PlaygroundMessage(Base):
    __tablename__ = "playground_messages"

    __table_args__ = (
        UniqueConstraint(
            "conversation_id",
            "message_order",
            name="uq_playground_message_order",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    conversation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "playground_conversations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    message_order: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    conversation: Mapped["PlaygroundConversation"] = relationship(
        back_populates="messages",
    )
