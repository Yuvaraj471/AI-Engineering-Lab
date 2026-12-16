from app.config import (
    RAG_MAX_CONTEXT_CHARS,
    RAG_MAX_CONTEXT_CHUNKS,
)
from app.logger import get_logger

logger = get_logger(__name__)


class ContextBuilderService:

    def __init__(
        self,
        max_context_chars: int = RAG_MAX_CONTEXT_CHARS,
        max_context_chunks: int = RAG_MAX_CONTEXT_CHUNKS,
    ):
        if max_context_chars <= 0:
            raise ValueError("Maximum context characters must be greater than zero")

        if max_context_chunks <= 0:
            raise ValueError("Maximum context chunks must be greater than zero")

        self.max_context_chars = max_context_chars
        self.max_context_chunks = max_context_chunks

    def build_context(
        self,
        retrieved_chunks: list[dict],
    ) -> tuple[str, list[dict]]:

        if not retrieved_chunks:
            return "", []

        context_parts = []
        included_chunks = []
        total_chars = 0

        separator = "\n\n"

        for chunk in retrieved_chunks:

            if len(included_chunks) >= self.max_context_chunks:
                break

            if not isinstance(chunk, dict):
                continue

            chunk_text = chunk.get("text")

            if not isinstance(chunk_text, str):
                continue

            chunk_text = chunk_text.strip()

            if not chunk_text:
                continue

            separator_chars = len(separator) if context_parts else 0

            remaining_chars = self.max_context_chars - total_chars - separator_chars

            if remaining_chars <= 0:
                break

            if len(chunk_text) > remaining_chars:
                chunk_text = chunk_text[:remaining_chars].rstrip()

            if not chunk_text:
                break

            context_parts.append(chunk_text)
            total_chars += separator_chars + len(chunk_text)

            included_chunks.append(
                {
                    **chunk,
                    "text": chunk_text,
                }
            )

            if total_chars >= self.max_context_chars:
                break

        context = separator.join(context_parts)

        logger.info(
            "RAG context built: %s chunks, %s characters",
            len(included_chunks),
            len(context),
        )

        return context, included_chunks


context_builder_service = ContextBuilderService()
