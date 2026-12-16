from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    # Gemini configuration
    GEMINI_API_KEY: SecretStr
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # API security
    API_SECRET_KEY: SecretStr

    # Dashboard authentication
    DASHBOARD_PASSWORD: SecretStr
    SESSION_SECRET_KEY: SecretStr

    # PostgreSQL configuration
    POSTGRES_DB: str = "ai_engineering_lab"
    POSTGRES_USER: str = "aiuser"
    POSTGRES_PASSWORD: SecretStr = SecretStr("development-only")
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432

    # Qdrant configuration
    QDRANT_HOST: str = "localhost"
    QDRANT_PORT: int = 6333
    QDRANT_COLLECTION: str = "ai_engineering_documents"

    # RAG configuration
    RAG_MAX_CONTEXT_CHARS: int = 12000
    RAG_MAX_CONTEXT_CHUNKS: int = 5

    # Application configuration
    APP_ENV: str = "development"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    def validate_environment(self):

        if self.APP_ENV not in {
            "development",
            "testing",
            "production",
        }:
            raise ValueError("Invalid APP_ENV value")

        if self.LOG_LEVEL not in {
            "DEBUG",
            "INFO",
            "WARNING",
            "ERROR",
            "CRITICAL",
        }:
            raise ValueError("Invalid LOG_LEVEL value")

        if not 1 <= self.POSTGRES_PORT <= 65535:
            raise ValueError("Invalid POSTGRES_PORT value")

        if not 1 <= self.QDRANT_PORT <= 65535:
            raise ValueError("Invalid QDRANT_PORT value")

        if self.RAG_MAX_CONTEXT_CHARS <= 0:
            raise ValueError("Invalid RAG_MAX_CONTEXT_CHARS value")

        if self.RAG_MAX_CONTEXT_CHUNKS <= 0:
            raise ValueError("Invalid RAG_MAX_CONTEXT_CHUNKS value")


settings = Settings()
settings.validate_environment()


# Gemini exports
GEMINI_API_KEY = settings.GEMINI_API_KEY
GEMINI_MODEL = settings.GEMINI_MODEL

# Application exports
APP_ENV = settings.APP_ENV
DEBUG = settings.DEBUG
LOG_LEVEL = settings.LOG_LEVEL

# PostgreSQL exports
POSTGRES_DB = settings.POSTGRES_DB
POSTGRES_USER = settings.POSTGRES_USER
POSTGRES_HOST = settings.POSTGRES_HOST
POSTGRES_PORT = settings.POSTGRES_PORT

# Qdrant exports
QDRANT_HOST = settings.QDRANT_HOST
QDRANT_PORT = settings.QDRANT_PORT
QDRANT_COLLECTION = settings.QDRANT_COLLECTION

# RAG exports
RAG_MAX_CONTEXT_CHARS = settings.RAG_MAX_CONTEXT_CHARS
RAG_MAX_CONTEXT_CHUNKS = settings.RAG_MAX_CONTEXT_CHUNKS
