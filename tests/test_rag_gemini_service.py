from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from google.genai import types

from app.rag.services.rag_gemini_service import (
    generate_rag_response,
)


def test_generate_rag_response_success():

    mock_response = SimpleNamespace(text="RAG combines retrieval with generation.")

    with (
        patch(
            "app.rag.services.rag_gemini_service.client.aio.models.generate_content",
            new_callable=AsyncMock,
            return_value=mock_response,
        ) as mock_generate,
        patch("app.rag.services.rag_gemini_service.log_execution_time"),
    ):

        result = __import__("asyncio").run(generate_rag_response("Explain RAG"))

    assert result == "RAG combines retrieval with generation."

    mock_generate.assert_awaited_once()

    call_kwargs = mock_generate.call_args.kwargs

    assert call_kwargs["contents"] == "Explain RAG"

    config = call_kwargs["config"]

    assert isinstance(config, types.GenerateContentConfig)
    assert config.temperature == 0.2


def test_generate_rag_response_rejects_empty_prompt():

    with pytest.raises(
        ValueError,
        match="RAG prompt cannot be empty",
    ):
        __import__("asyncio").run(generate_rag_response(""))


def test_generate_rag_response_rejects_empty_gemini_response():

    mock_response = SimpleNamespace(text=None)

    with (
        patch(
            "app.rag.services.rag_gemini_service.client.aio.models.generate_content",
            new_callable=AsyncMock,
            return_value=mock_response,
        ),
        pytest.raises(
            RuntimeError,
            match="Failed to generate RAG response",
        ),
    ):

        __import__("asyncio").run(generate_rag_response("Explain RAG"))


def test_generate_rag_response_handles_gemini_failure():

    with (
        patch(
            "app.rag.services.rag_gemini_service.client.aio.models.generate_content",
            new_callable=AsyncMock,
            side_effect=Exception("Gemini API failure"),
        ),
        pytest.raises(
            RuntimeError,
            match="Failed to generate RAG response",
        ),
    ):

        __import__("asyncio").run(generate_rag_response("Explain RAG"))
