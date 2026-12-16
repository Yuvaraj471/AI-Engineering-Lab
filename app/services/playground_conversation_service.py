from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import PlaygroundConversation, PlaygroundMessage

MAX_CONTEXT_MESSAGES = 10
MAX_MESSAGE_CONTEXT_CHARS = 4000
MAX_TOTAL_CONTEXT_CHARS = 12000


def create_conversation(
    db: Session,
    session_fingerprint: str,
    message: str,
    difficulty: str,
) -> PlaygroundConversation:
    conversation = PlaygroundConversation(
        session_fingerprint=session_fingerprint,
        title=message.strip()[:80],
        difficulty=difficulty,
    )

    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return conversation


def get_owned_conversation(
    db: Session,
    conversation_id: UUID,
    session_fingerprint: str,
) -> PlaygroundConversation:
    statement = select(PlaygroundConversation).where(
        PlaygroundConversation.id == conversation_id,
        PlaygroundConversation.session_fingerprint == session_fingerprint,
    )

    conversation = db.scalar(statement)

    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    return conversation


def list_conversations(
    db: Session,
    session_fingerprint: str,
) -> list[PlaygroundConversation]:
    statement = (
        select(PlaygroundConversation)
        .where(PlaygroundConversation.session_fingerprint == session_fingerprint)
        .order_by(PlaygroundConversation.updated_at.desc())
    )

    return list(db.scalars(statement).all())


def add_message(
    db: Session,
    conversation: PlaygroundConversation,
    role: str,
    content: str,
) -> PlaygroundMessage:
    if role not in {"user", "assistant"}:
        raise ValueError("Invalid conversation message role")

    last_order_statement = select(func.max(PlaygroundMessage.message_order)).where(
        PlaygroundMessage.conversation_id == conversation.id
    )

    last_order = db.scalar(last_order_statement)

    next_order = (last_order or 0) + 1

    message = PlaygroundMessage(
        conversation_id=conversation.id,
        message_order=next_order,
        role=role,
        content=content,
    )

    conversation.updated_at = datetime.now(UTC)

    db.add(message)
    db.commit()
    db.refresh(message)

    return message


def create_conversation_with_exchange(
    db: Session,
    session_fingerprint: str,
    user_message: str,
    assistant_content: str,
    difficulty: str,
) -> PlaygroundConversation:
    """Create a conversation and its initial user/assistant exchange atomically."""
    conversation = PlaygroundConversation(
        session_fingerprint=session_fingerprint,
        title=user_message.strip()[:80],
        difficulty=difficulty,
    )

    try:
        db.add(conversation)
        db.flush()

        user_entry = PlaygroundMessage(
            conversation_id=conversation.id,
            message_order=1,
            role="user",
            content=user_message,
        )
        assistant_entry = PlaygroundMessage(
            conversation_id=conversation.id,
            message_order=2,
            role="assistant",
            content=assistant_content,
        )

        db.add_all([user_entry, assistant_entry])
        db.commit()
        db.refresh(conversation)
        return conversation
    except Exception:
        db.rollback()
        raise


def add_conversation_exchange(
    db: Session,
    conversation: PlaygroundConversation,
    user_message: str,
    assistant_content: str,
) -> tuple[PlaygroundMessage, PlaygroundMessage]:
    """Persist a user message and its assistant response atomically in order."""
    last_order_statement = select(func.max(PlaygroundMessage.message_order)).where(
        PlaygroundMessage.conversation_id == conversation.id
    )
    last_order = db.scalar(last_order_statement)
    next_order = (last_order or 0) + 1

    user_entry = PlaygroundMessage(
        conversation_id=conversation.id,
        message_order=next_order,
        role="user",
        content=user_message,
    )
    assistant_entry = PlaygroundMessage(
        conversation_id=conversation.id,
        message_order=next_order + 1,
        role="assistant",
        content=assistant_content,
    )

    conversation.updated_at = datetime.now(UTC)

    try:
        db.add_all([user_entry, assistant_entry])
        db.commit()
        db.refresh(user_entry)
        db.refresh(assistant_entry)
        return user_entry, assistant_entry
    except Exception:
        db.rollback()
        raise


def get_conversation_messages(
    db: Session,
    conversation: PlaygroundConversation,
) -> list[PlaygroundMessage]:
    statement = (
        select(PlaygroundMessage)
        .where(PlaygroundMessage.conversation_id == conversation.id)
        .order_by(PlaygroundMessage.message_order.asc())
    )

    return list(db.scalars(statement).all())


def get_recent_conversation_context(
    db: Session,
    conversation: PlaygroundConversation,
) -> list[dict[str, str]]:
    statement = (
        select(PlaygroundMessage)
        .where(PlaygroundMessage.conversation_id == conversation.id)
        .order_by(PlaygroundMessage.message_order.desc())
        .limit(MAX_CONTEXT_MESSAGES)
    )

    messages = list(db.scalars(statement).all())
    messages.reverse()

    context = []
    total_chars = 0

    for message in messages:
        remaining_chars = MAX_TOTAL_CONTEXT_CHARS - total_chars

        if remaining_chars <= 0:
            break

        content = message.content[:MAX_MESSAGE_CONTEXT_CHARS]
        content = content[:remaining_chars]

        context.append(
            {
                "role": message.role,
                "content": content,
            }
        )

        total_chars += len(content)

    return context


def delete_conversation(
    db: Session,
    conversation: PlaygroundConversation,
) -> None:
    db.delete(conversation)
    db.commit()
