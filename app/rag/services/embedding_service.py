from sentence_transformers import SentenceTransformer

from app.logger import get_logger

logger = get_logger(__name__)


class EmbeddingService:

    def __init__(self):
        self.model_name = "sentence-transformers/all-MiniLM-L6-v2"
        self.model = None

    def _load_model(self):

        if self.model is None:

            logger.info(
                "Loading embedding model: %s",
                self.model_name,
            )

            self.model = SentenceTransformer(self.model_name)

            logger.info("Embedding model loaded successfully")

        return self.model

    def generate_embedding(self, text: str) -> list[float]:

        if not text or not text.strip():
            raise ValueError("Input text cannot be empty")

        model = self._load_model()

        embedding = model.encode(
            text,
            normalize_embeddings=True,
        )

        return embedding.tolist()

    def generate_embeddings(self, texts: list[str]) -> list[list[float]]:

        if not texts:
            raise ValueError("Input texts cannot be empty")

        model = self._load_model()

        embeddings = model.encode(
            texts,
            normalize_embeddings=True,
        )

        return embeddings.tolist()


embedding_service = EmbeddingService()
