import json
import logging
import os
from datetime import UTC, datetime
from logging.handlers import RotatingFileHandler
from typing import ClassVar

from app.config import settings

os.makedirs("logs", exist_ok=True)


class JSONFormatter(logging.Formatter):

    STRUCTURED_FIELDS: ClassVar[set[str]] = {
        "request_id",
        "duration_seconds",
        "document_id",
        "deleted_vectors",
        "status",
    }

    def format(self, record: logging.LogRecord) -> str:
        log_data = {
            "timestamp": datetime.fromtimestamp(
                record.created,
                tz=UTC,
            ).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }

        for field in self.STRUCTURED_FIELDS:
            value = getattr(record, field, None)

            if value is not None:
                log_data[field] = value

        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)

        return json.dumps(
            log_data,
            ensure_ascii=False,
        )


file_handler = RotatingFileHandler(
    "logs/app.log",
    maxBytes=1024 * 1024,
    backupCount=5,
    encoding="utf-8",
)

console_handler = logging.StreamHandler()

json_formatter = JSONFormatter()

file_handler.setFormatter(json_formatter)
console_handler.setFormatter(json_formatter)


logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper()),
    handlers=[
        console_handler,
        file_handler,
    ],
    force=True,
)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
