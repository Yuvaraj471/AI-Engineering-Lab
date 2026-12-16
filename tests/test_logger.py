import json
import logging
from datetime import UTC, datetime

import pytest

from app.logger import JSONFormatter


@pytest.fixture
def formatter():
    return JSONFormatter()


def create_record(
    message="Test message",
    level=logging.INFO,
    **extra_fields,
):
    record = logging.LogRecord(
        name="test.logger",
        level=level,
        pathname="test.py",
        lineno=10,
        msg=message,
        args=(),
        exc_info=None,
    )

    for key, value in extra_fields.items():
        setattr(record, key, value)

    return record


def test_json_formatter_returns_valid_json(formatter):
    record = create_record()

    result = json.loads(formatter.format(record))

    assert result["message"] == "Test message"
    assert result["level"] == "INFO"
    assert result["logger"] == "test.logger"


def test_json_formatter_includes_utc_timestamp(formatter):
    record = create_record()

    result = json.loads(formatter.format(record))

    timestamp = datetime.fromisoformat(result["timestamp"])

    assert timestamp.tzinfo == UTC


def test_json_formatter_includes_request_id(formatter):
    record = create_record(
        request_id="test-request-123",
    )

    result = json.loads(formatter.format(record))

    assert result["request_id"] == "test-request-123"


def test_json_formatter_includes_duration(formatter):
    record = create_record(
        duration_seconds=1.25,
    )

    result = json.loads(formatter.format(record))

    assert result["duration_seconds"] == 1.25


def test_json_formatter_includes_document_metadata(formatter):
    record = create_record(
        document_id="test-document-123",
        deleted_vectors=5,
        status="deleted",
    )

    result = json.loads(formatter.format(record))

    assert result["document_id"] == "test-document-123"
    assert result["deleted_vectors"] == 5
    assert result["status"] == "deleted"


def test_json_formatter_includes_exception(formatter):
    try:
        raise ValueError("Test exception")
    except ValueError:
        import sys

        record = create_record(
            message="Operation failed",
            level=logging.ERROR,
        )
        record.exc_info = sys.exc_info()

    result = json.loads(formatter.format(record))

    assert "ValueError: Test exception" in result["exception"]


def test_json_formatter_excludes_unapproved_fields(formatter):
    record = create_record(
        request_id="test-request-123",
        secret_value="sensitive-data",
    )

    result = json.loads(formatter.format(record))

    assert result["request_id"] == "test-request-123"
    assert "secret_value" not in result
    assert "sensitive-data" not in json.dumps(result)
