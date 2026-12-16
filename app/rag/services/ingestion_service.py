from pathlib import Path
from uuid import UUID

from app.logger import get_logger
from app.rag.services.document_service import document_service
from app.rag.services.embedding_service import embedding_service
from app.rag.services.vector_store_service import vector_store_service
from app.rag.utils.document_hash import generate_document_hash
from app.rag.utils.text_chunker import text_chunker

logger = get_logger(__name__)


class IngestionService:

    def ingest_document(
        self,
        file_path: str,
        document_id: str,
        document_name: str | None = None,
    ) -> dict:

        path = Path(file_path)

        if not path.exists():
            raise FileNotFoundError(f"Document not found: {file_path}")

        try:
            UUID(document_id)
        except ValueError as exc:
            raise ValueError("Invalid document ID") from exc

        logical_name = document_name or path.name

        logger.info(
            "Document ingestion started: %s | Document ID: %s",
            logical_name,
            document_id,
        )

        try:
            extracted_text = document_service.extract_text(str(path))

            document_hash = generate_document_hash(extracted_text)

            chunks = text_chunker.split_text(extracted_text)

            embeddings = embedding_service.generate_embeddings(chunks)

            point_ids = vector_store_service.store_chunks(
                chunks=chunks,
                embeddings=embeddings,
                document_name=logical_name,
                document_id=document_id,
                document_hash=document_hash,
            )

            result = {
                "document_id": document_id,
                "document_name": logical_name,
                "document_hash": document_hash,
                "total_chunks": len(chunks),
                "stored_vectors": len(point_ids),
                "status": "success",
            }

            logger.info(
                "Document ingestion completed: %s | Chunks: %s",
                logical_name,
                len(chunks),
            )

            return result

        except Exception:
            logger.exception(
                "Document ingestion failed: %s",
                logical_name,
            )
            raise


ingestion_service = IngestionService()
