from qdrant_client import QdrantClient

from app.config import (
    QDRANT_COLLECTION,
    QDRANT_HOST,
    QDRANT_PORT,
)
from app.logger import get_logger

logger = get_logger(__name__)


class QdrantService:

    def __init__(self):
        self.client = None
        self.collection_name = QDRANT_COLLECTION

    def initialize(self):
        """Create the Qdrant client only when required."""
        if self.client is None:
            self.client = QdrantClient(
                host=QDRANT_HOST,
                port=QDRANT_PORT,
            )

            logger.info("Qdrant client initialized")

        return self.client

    def check_connection(self) -> bool:
        try:
            client = self.initialize()
            client.get_collections()

            logger.info("Qdrant connection successful")
            return True

        except Exception:
            logger.exception("Qdrant connection failed")
            return False

    def close(self):
        if self.client is not None:
            self.client.close()
            self.client = None

            logger.info("Qdrant connection closed")


qdrant_service = QdrantService()
