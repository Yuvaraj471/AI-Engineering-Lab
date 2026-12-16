from uuid import UUID, uuid5

from qdrant_client.models import (
    FieldCondition,
    Filter,
    FilterSelector,
    MatchValue,
    PointStruct,
)

from app.logger import get_logger
from app.rag.services.qdrant_service import qdrant_service

logger = get_logger(__name__)

DOCUMENT_NAMESPACE = UUID("12345678-1234-5678-1234-567812345678")


class VectorStoreService:

    def __init__(self):
        self.client = qdrant_service.initialize()
        self.collection_name = qdrant_service.collection_name
        self.vector_size = 384

    def store_chunks(
        self,
        chunks: list[str],
        embeddings: list[list[float]],
        document_name: str,
        document_id: str,
        document_hash: str,
    ) -> list[str]:

        if not chunks:
            raise ValueError("Chunks cannot be empty")

        if len(chunks) != len(embeddings):
            raise ValueError("Number of chunks and embeddings must match")

        if not document_name.strip():
            raise ValueError("Document name cannot be empty")

        if not document_hash.strip():
            raise ValueError("Document hash cannot be empty")

        try:
            document_uuid = UUID(document_id)
            document_id = str(document_uuid)
        except ValueError as exc:
            raise ValueError("Invalid document ID") from exc

        points = []
        point_ids = []

        for index, (chunk, embedding) in enumerate(zip(chunks, embeddings)):

            if len(embedding) != self.vector_size:
                raise ValueError(
                    f"Embedding must contain {self.vector_size} dimensions"
                )

            point_id = str(uuid5(document_uuid, str(index)))

            points.append(
                PointStruct(
                    id=point_id,
                    vector=embedding,
                    payload={
                        "document_id": document_id,
                        "document_hash": document_hash,
                        "document_name": document_name,
                        "chunk_index": index,
                        "text": chunk,
                    },
                )
            )

            point_ids.append(point_id)

        document_filter = Filter(
            must=[
                FieldCondition(
                    key="document_id",
                    match=MatchValue(value=document_id),
                )
            ]
        )

        existing_count = self.client.count(
            collection_name=self.collection_name,
            count_filter=document_filter,
            exact=True,
        ).count

        if existing_count > 0:
            self.client.delete(
                collection_name=self.collection_name,
                points_selector=FilterSelector(
                    filter=document_filter,
                ),
                wait=True,
            )

            logger.info(
                "Removed %s existing vectors before document update | "
                "Document ID: %s",
                existing_count,
                document_id,
            )

        self.client.upsert(
            collection_name=self.collection_name,
            points=points,
            wait=True,
        )

        logger.info(
            "Stored %s document chunks in Qdrant | Document ID: %s",
            len(points),
            document_id,
        )

        return point_ids

    def delete_document(self, document_id: str) -> int:

        try:
            document_id = str(UUID(document_id))
        except ValueError as exc:
            raise ValueError("Invalid document ID") from exc

        document_filter = Filter(
            must=[
                FieldCondition(
                    key="document_id",
                    match=MatchValue(value=document_id),
                )
            ]
        )

        result = self.client.count(
            collection_name=self.collection_name,
            count_filter=document_filter,
            exact=True,
        )

        deleted_count = result.count

        if deleted_count == 0:
            logger.info(
                "No vectors found for document ID: %s",
                document_id,
            )
            return 0

        self.client.delete(
            collection_name=self.collection_name,
            points_selector=FilterSelector(
                filter=document_filter,
            ),
            wait=True,
        )

        logger.info(
            "Deleted %s vectors for document ID: %s",
            deleted_count,
            document_id,
        )

        return deleted_count

    def list_documents(self, batch_size: int = 256) -> list[dict]:
        """List unique documents and actual chunk counts from Qdrant payloads."""
        if batch_size <= 0:
            raise ValueError("Batch size must be greater than zero")

        if self.client.collection_exists(self.collection_name) is False:
            logger.info(
                "Qdrant collection does not exist yet: %s",
                self.collection_name,
            )
            return []

        documents_by_id: dict[str, dict] = {}
        next_offset = None

        while True:
            points, next_offset = self.client.scroll(
                collection_name=self.collection_name,
                limit=batch_size,
                offset=next_offset,
                with_payload=[
                    "document_id",
                    "document_name",
                    "document_hash",
                ],
                with_vectors=False,
            )

            for point in points:
                payload = point.payload or {}
                raw_doc_id = payload.get("document_id")

                if not isinstance(raw_doc_id, str) or not raw_doc_id.strip():
                    continue

                doc_id = raw_doc_id.strip()
                existing = documents_by_id.get(doc_id)

                if existing is None:
                    documents_by_id[doc_id] = {
                        "document_id": doc_id,
                        "document_name": (
                            payload.get("document_name") or "Unknown document"
                        ),
                        "document_hash": payload.get("document_hash") or "",
                        "chunk_count": 1,
                    }
                else:
                    existing["chunk_count"] += 1
                    if existing["document_name"] == "Unknown document" and payload.get(
                        "document_name"
                    ):
                        existing["document_name"] = payload["document_name"]
                    if not existing["document_hash"] and payload.get("document_hash"):
                        existing["document_hash"] = payload["document_hash"]

            if next_offset is None or not points:
                break

        documents = sorted(
            documents_by_id.values(),
            key=lambda item: (
                item["document_name"].casefold(),
                item["document_id"],
            ),
        )

        logger.info(
            "Listed %s unique documents from Qdrant collection: %s",
            len(documents),
            self.collection_name,
        )

        return documents


vector_store_service = VectorStoreService()
