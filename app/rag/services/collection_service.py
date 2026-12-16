from qdrant_client.models import Distance, VectorParams

from app.logger import get_logger
from app.rag.services.qdrant_service import qdrant_service

logger = get_logger(__name__)


class CollectionService:

    def __init__(self):
        self.client = qdrant_service.client
        self.collection_name = qdrant_service.collection_name

    def create_collection(self):

        try:
            collections = self.client.get_collections()

            existing_collections = [
                collection.name for collection in collections.collections
            ]

            if self.collection_name in existing_collections:
                logger.info(
                    "Qdrant collection already exists: %s",
                    self.collection_name,
                )

                return

            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(
                    size=384,
                    distance=Distance.COSINE,
                ),
            )

            logger.info(
                "Qdrant collection created: %s",
                self.collection_name,
            )

        except Exception:
            logger.exception("Failed to create Qdrant collection")
            raise

    def collection_exists(self) -> bool:

        collections = self.client.get_collections()

        return any(
            collection.name == self.collection_name
            for collection in collections.collections
        )


collection_service = CollectionService()
