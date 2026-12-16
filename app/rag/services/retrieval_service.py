from app.logger import get_logger
from app.rag.services.embedding_service import embedding_service
from app.rag.services.qdrant_service import qdrant_service

logger = get_logger(__name__)


class RetrievalService:

    def __init__(self):
        self.client = qdrant_service.initialize()
        self.collection_name = qdrant_service.collection_name

    def search(
        self,
        query: str,
        limit: int = 5,
        score_threshold: float = 0.30,
    ) -> list[dict]:

        if not query or not query.strip():
            raise ValueError("Search query cannot be empty")

        if limit <= 0:
            raise ValueError("Search limit must be greater than zero")

        if not 0 <= score_threshold <= 1:
            raise ValueError("Score threshold must be between 0 and 1")

        query_embedding = embedding_service.generate_embedding(query)

        results = self.client.query_points(
            collection_name=self.collection_name,
            query=query_embedding,
            limit=limit,
            score_threshold=score_threshold,
            with_payload=True,
        ).points

        retrieved_chunks = []
        seen_texts = set()
        skipped_chunks = 0

        for result in results:

            payload = result.payload or {}

            chunk_text = payload.get("text")

            if not isinstance(chunk_text, str) or not chunk_text.strip():
                skipped_chunks += 1
                continue

            normalized_text = chunk_text.strip().casefold()

            if normalized_text in seen_texts:
                skipped_chunks += 1
                continue

            seen_texts.add(normalized_text)

            retrieved_chunks.append(
                {
                    "document_name": payload.get(
                        "document_name",
                        "Unknown document",
                    ),
                    "chunk_index": payload.get("chunk_index"),
                    "text": chunk_text.strip(),
                    "score": result.score,
                }
            )

        logger.info(
            "Retrieved %s relevant chunks; skipped %s invalid or duplicate chunks",
            len(retrieved_chunks),
            skipped_chunks,
        )

        return retrieved_chunks


retrieval_service = RetrievalService()
