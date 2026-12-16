from unittest.mock import MagicMock, patch

import pytest

from app.rag.services.retrieval_service import RetrievalService


@pytest.fixture
def retrieval_service():
    service = RetrievalService.__new__(RetrievalService)
    service.client = MagicMock()
    service.collection_name = "test_collection"
    return service


def test_search_success(retrieval_service):
    mock_point = MagicMock()
    mock_point.payload = {
        "document_name": "test_document.txt",
        "chunk_index": 0,
        "text": "RAG combines retrieval with generation.",
    }
    mock_point.score = 0.85

    retrieval_service.client.query_points.return_value.points = [mock_point]

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        results = retrieval_service.search("What is RAG?")

    assert len(results) == 1
    assert results[0]["document_name"] == "test_document.txt"
    assert results[0]["chunk_index"] == 0
    assert results[0]["text"] == "RAG combines retrieval with generation."
    assert results[0]["score"] == 0.85


def test_search_empty_query(retrieval_service):
    with pytest.raises(ValueError, match="Search query cannot be empty"):
        retrieval_service.search("")


def test_search_whitespace_query(retrieval_service):
    with pytest.raises(ValueError, match="Search query cannot be empty"):
        retrieval_service.search("   ")


def test_search_invalid_limit(retrieval_service):
    with pytest.raises(ValueError, match="Search limit must be greater than zero"):
        retrieval_service.search("What is RAG?", limit=0)


def test_search_invalid_score_threshold(retrieval_service):
    with pytest.raises(ValueError, match="Score threshold must be between 0 and 1"):
        retrieval_service.search("What is RAG?", score_threshold=1.5)


def test_search_no_results(retrieval_service):
    retrieval_service.client.query_points.return_value.points = []

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        results = retrieval_service.search("What is RAG?")

    assert results == []


def test_search_uses_configured_parameters(retrieval_service):
    retrieval_service.client.query_points.return_value.points = []

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        retrieval_service.search(
            "Explain vector databases",
            limit=3,
            score_threshold=0.5,
        )

    retrieval_service.client.query_points.assert_called_once_with(
        collection_name="test_collection",
        query=[0.1] * 384,
        limit=3,
        score_threshold=0.5,
        with_payload=True,
    )


def test_search_skips_missing_payload(retrieval_service):
    mock_point = MagicMock()
    mock_point.payload = None
    mock_point.score = 0.85

    retrieval_service.client.query_points.return_value.points = [mock_point]

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        results = retrieval_service.search("What is RAG?")

    assert results == []


def test_search_skips_missing_text(retrieval_service):
    mock_point = MagicMock()
    mock_point.payload = {
        "document_name": "test_document.txt",
        "chunk_index": 0,
    }
    mock_point.score = 0.85

    retrieval_service.client.query_points.return_value.points = [mock_point]

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        results = retrieval_service.search("What is RAG?")

    assert results == []


def test_search_removes_duplicate_chunks(retrieval_service):
    first_point = MagicMock()
    first_point.payload = {
        "document_name": "document1.txt",
        "chunk_index": 0,
        "text": "RAG combines retrieval with generation.",
    }
    first_point.score = 0.90

    second_point = MagicMock()
    second_point.payload = {
        "document_name": "document2.txt",
        "chunk_index": 1,
        "text": "  rag combines retrieval with generation.  ",
    }
    second_point.score = 0.85

    retrieval_service.client.query_points.return_value.points = [
        first_point,
        second_point,
    ]

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        results = retrieval_service.search("What is RAG?")

    assert len(results) == 1
    assert results[0]["document_name"] == "document1.txt"
    assert results[0]["score"] == 0.90


def test_search_uses_default_document_name(retrieval_service):
    mock_point = MagicMock()
    mock_point.payload = {
        "chunk_index": 0,
        "text": "RAG combines retrieval with generation.",
    }
    mock_point.score = 0.85

    retrieval_service.client.query_points.return_value.points = [mock_point]

    with patch(
        "app.rag.services.retrieval_service.embedding_service.generate_embedding",
        return_value=[0.1] * 384,
    ):
        results = retrieval_service.search("What is RAG?")

    assert len(results) == 1
    assert results[0]["document_name"] == "Unknown document"
