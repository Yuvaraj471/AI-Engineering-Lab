from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.rate_limiter import limiter
from app.services.dashboard_auth_service import create_dashboard_session
from app.services.dashboard_session_service import SESSION_COOKIE_NAME


@pytest.fixture
def rag_client():

    limiter.reset()

    with TestClient(
        app,
        raise_server_exceptions=False,
        headers={"X-API-Key": settings.API_SECRET_KEY.get_secret_value()},
    ) as test_client:

        yield test_client

    app.dependency_overrides.clear()
    limiter.reset()


def test_rag_ask_success(rag_client):

    mock_result = {
        "question": "What is RAG?",
        "answer": "RAG combines document retrieval with LLMs.",
        "sources": [
            {
                "document_name": "test_document.txt",
                "chunk_index": 0,
                "score": 0.85,
            }
        ],
    }

    with patch(
        "app.rag.routes.rag_pipeline.ask",
        return_value=mock_result,
    ):

        response = rag_client.post(
            "/rag/ask",
            json={
                "question": "What is RAG?",
                "limit": 5,
            },
        )

    assert response.status_code == 200

    data = response.json()

    assert data["question"] == "What is RAG?"
    assert data["answer"] == "RAG combines document retrieval with LLMs."
    assert len(data["sources"]) == 1
    assert data["sources"][0]["document_name"] == "test_document.txt"


def test_rag_ask_invalid_question(rag_client):

    response = rag_client.post(
        "/rag/ask",
        json={
            "question": "Hi",
            "limit": 5,
        },
    )

    assert response.status_code == 422


def test_rag_ask_invalid_limit(rag_client):

    response = rag_client.post(
        "/rag/ask",
        json={
            "question": "Explain RAG",
            "limit": 20,
        },
    )

    assert response.status_code == 422


def test_rag_ask_without_api_key():

    with TestClient(app) as test_client:

        response = test_client.post(
            "/rag/ask",
            json={
                "question": "Explain RAG",
                "limit": 5,
            },
        )

    assert response.status_code == 401


def test_rag_ask_pipeline_failure(rag_client):

    with patch(
        "app.rag.routes.rag_pipeline.ask",
        side_effect=Exception("Test pipeline failure"),
    ):

        response = rag_client.post(
            "/rag/ask",
            json={
                "question": "Explain RAG",
                "limit": 5,
            },
        )

    assert response.status_code == 500

    assert response.json()["detail"] == ("RAG question processing failed.")


def test_document_upload_success(rag_client, tmp_path):

    document_id = "12345678-1234-5678-1234-567812345678"

    mock_result = {
        "document_id": document_id,
        "document_name": "test_document.txt",
        "document_hash": "a" * 64,
        "total_chunks": 2,
        "stored_vectors": 2,
        "status": "success",
    }

    with (
        patch("app.rag.routes.UPLOAD_DIR", tmp_path),
        patch(
            "app.rag.routes.ingestion_service.ingest_document",
            return_value=mock_result,
        ) as mock_ingest,
    ):

        response = rag_client.post(
            "/documents/upload",
            files={
                "file": (
                    "test_document.txt",
                    b"Artificial Intelligence and RAG testing.",
                    "text/plain",
                )
            },
        )

    assert response.status_code == 201

    data = response.json()

    assert data["document_id"] == document_id
    assert data["document_hash"] == "a" * 64
    assert data["total_chunks"] == 2
    assert data["stored_vectors"] == 2
    assert data["status"] == "success"
    assert data["document_name"] == "test_document.txt"

    mock_ingest.assert_called_once()

    call_kwargs = mock_ingest.call_args.kwargs

    assert call_kwargs["document_id"]
    assert call_kwargs["document_name"] == "test_document.txt"


def test_document_upload_with_existing_document_id(rag_client, tmp_path):

    document_id = "12345678-1234-5678-1234-567812345678"

    mock_result = {
        "document_id": document_id,
        "document_name": "updated_document.txt",
        "document_hash": "b" * 64,
        "total_chunks": 3,
        "stored_vectors": 3,
        "status": "success",
    }

    with (
        patch("app.rag.routes.UPLOAD_DIR", tmp_path),
        patch(
            "app.rag.routes.ingestion_service.ingest_document",
            return_value=mock_result,
        ) as mock_ingest,
    ):

        response = rag_client.post(
            "/documents/upload",
            data={"document_id": document_id},
            files={
                "file": (
                    "updated_document.txt",
                    b"Updated RAG document content.",
                    "text/plain",
                )
            },
        )

    assert response.status_code == 201

    data = response.json()

    assert data["document_id"] == document_id
    assert data["document_hash"] == "b" * 64

    call_kwargs = mock_ingest.call_args.kwargs

    assert call_kwargs["document_id"] == document_id
    assert call_kwargs["document_name"] == "updated_document.txt"


def test_document_upload_invalid_document_id(rag_client):

    response = rag_client.post(
        "/documents/upload",
        data={"document_id": "invalid-id"},
        files={
            "file": (
                "test_document.txt",
                b"Test document content.",
                "text/plain",
            )
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid document ID."


def test_document_upload_unsupported_file(rag_client):

    response = rag_client.post(
        "/documents/upload",
        files={
            "file": (
                "test_document.docx",
                b"Unsupported document",
                "application/octet-stream",
            )
        },
    )

    assert response.status_code == 415


def test_document_upload_empty_file(rag_client):

    response = rag_client.post(
        "/documents/upload",
        files={
            "file": ("empty.txt", b"", "text/plain"),
        },
    )

    assert response.status_code == 400


def test_document_upload_too_large(rag_client):

    large_content = b"A" * (10 * 1024 * 1024 + 1)

    response = rag_client.post(
        "/documents/upload",
        files={
            "file": ("large.txt", large_content, "text/plain"),
        },
    )

    assert response.status_code == 413


def test_document_upload_without_api_key():

    with TestClient(app) as test_client:

        response = test_client.post(
            "/documents/upload",
            files={
                "file": ("test.txt", b"Test content", "text/plain"),
            },
        )

    assert response.status_code == 401


def test_document_upload_ingestion_failure(rag_client, tmp_path):

    with (
        patch("app.rag.routes.UPLOAD_DIR", tmp_path),
        patch(
            "app.rag.routes.ingestion_service.ingest_document",
            side_effect=Exception("Test ingestion failure"),
        ),
    ):

        response = rag_client.post(
            "/documents/upload",
            files={
                "file": ("test.txt", b"Test content", "text/plain"),
            },
        )

    assert response.status_code == 500
    assert response.json()["detail"] == "Document ingestion failed."

    uploaded_files = list(tmp_path.iterdir())
    assert len(uploaded_files) == 0


def test_document_delete_success(rag_client):

    document_id = "12345678-1234-5678-1234-567812345678"

    with patch(
        "app.rag.routes.vector_store_service.delete_document",
        return_value=3,
    ) as mock_delete:

        response = rag_client.delete(f"/documents/{document_id}")

    assert response.status_code == 200

    data = response.json()

    assert data["document_id"] == document_id
    assert data["deleted_vectors"] == 3
    assert data["status"] == "deleted"

    mock_delete.assert_called_once_with(document_id=document_id)


def test_document_delete_not_found(rag_client):

    document_id = "12345678-1234-5678-1234-567812345678"

    with patch(
        "app.rag.routes.vector_store_service.delete_document",
        return_value=0,
    ):

        response = rag_client.delete(f"/documents/{document_id}")

    assert response.status_code == 200

    data = response.json()

    assert data["document_id"] == document_id
    assert data["deleted_vectors"] == 0
    assert data["status"] == "not_found"


def test_document_delete_invalid_id(rag_client):

    response = rag_client.delete("/documents/invalid-id")

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid document ID."


def test_document_delete_without_api_key():

    with TestClient(app) as test_client:

        response = test_client.delete("/documents/12345678-1234-5678-1234-567812345678")

    assert response.status_code == 401


def test_document_delete_logs_structured_metadata(
    rag_client,
    caplog,
):

    document_id = "12345678-1234-5678-1234-567812345678"

    with (
        caplog.at_level("INFO"),
        patch(
            "app.rag.routes.vector_store_service.delete_document",
            return_value=3,
        ),
    ):
        response = rag_client.delete(f"/documents/{document_id}")

    assert response.status_code == 200

    completion_record = next(
        record
        for record in caplog.records
        if record.message == "Document deletion completed"
    )

    duration_record = next(
        record
        for record in caplog.records
        if record.message == "Document deletion processing completed"
    )

    assert completion_record.request_id
    assert completion_record.document_id == document_id
    assert completion_record.deleted_vectors == 3
    assert completion_record.status == "deleted"

    assert duration_record.request_id
    assert duration_record.duration_seconds >= 0


def test_rag_ask_logs_structured_metadata(rag_client, caplog):

    mock_result = {
        "question": "What is RAG?",
        "answer": "RAG combines retrieval with generation.",
        "sources": [],
    }

    with (
        caplog.at_level("INFO"),
        patch(
            "app.rag.routes.rag_pipeline.ask",
            return_value=mock_result,
        ),
    ):
        response = rag_client.post(
            "/rag/ask",
            json={
                "question": "What is RAG?",
                "limit": 5,
            },
        )

    assert response.status_code == 200

    record = next(
        record
        for record in caplog.records
        if record.message == "RAG question processing completed"
    )

    assert record.request_id
    assert record.duration_seconds >= 0


def test_rag_ask_logs_exception(rag_client, caplog):

    with (
        caplog.at_level("ERROR"),
        patch(
            "app.rag.routes.rag_pipeline.ask",
            side_effect=RuntimeError("Test pipeline failure"),
        ),
    ):
        response = rag_client.post(
            "/rag/ask",
            json={
                "question": "Explain RAG",
                "limit": 5,
            },
        )

    assert response.status_code == 500

    record = next(
        record
        for record in caplog.records
        if record.message == "RAG question processing failed"
    )

    assert record.request_id
    assert record.exc_info is not None
    assert isinstance(record.exc_info[1], RuntimeError)


def test_document_upload_logs_structured_metadata(
    rag_client,
    tmp_path,
    caplog,
):

    document_id = "12345678-1234-5678-1234-567812345678"

    mock_result = {
        "document_id": document_id,
        "document_name": "test.txt",
        "document_hash": "a" * 64,
        "total_chunks": 1,
        "stored_vectors": 1,
        "status": "success",
    }

    with (
        caplog.at_level("INFO"),
        patch("app.rag.routes.UPLOAD_DIR", tmp_path),
        patch(
            "app.rag.routes.ingestion_service.ingest_document",
            return_value=mock_result,
        ),
    ):
        response = rag_client.post(
            "/documents/upload",
            files={
                "file": (
                    "test.txt",
                    b"Test document content.",
                    "text/plain",
                )
            },
        )

    assert response.status_code == 201

    record = next(
        record
        for record in caplog.records
        if record.message == "Document upload processing completed"
    )

    assert record.request_id
    assert record.duration_seconds >= 0


def test_rag_ask_with_valid_dashboard_session():
    limiter.reset()

    mock_result = {
        "question": "What is RAG?",
        "answer": "RAG retrieves context from Qdrant.",
        "sources": [],
    }

    with (
        patch("app.rag.routes.rag_pipeline.ask", return_value=mock_result),
        TestClient(app, raise_server_exceptions=False) as test_client,
    ):
        test_client.cookies.set(SESSION_COOKIE_NAME, create_dashboard_session())
        response = test_client.post(
            "/rag/ask",
            json={"question": "What is RAG?", "limit": 5},
        )

    assert response.status_code == 200
    assert response.json()["answer"] == "RAG retrieves context from Qdrant."


def test_document_upload_and_delete_with_valid_dashboard_session(tmp_path):
    limiter.reset()
    document_id = "12345678-1234-5678-1234-567812345678"

    mock_ingest_result = {
        "document_id": document_id,
        "document_name": "session_doc.txt",
        "document_hash": "c" * 64,
        "total_chunks": 1,
        "stored_vectors": 1,
        "status": "success",
    }

    with (
        patch("app.rag.routes.UPLOAD_DIR", tmp_path),
        patch(
            "app.rag.routes.ingestion_service.ingest_document",
            return_value=mock_ingest_result,
        ),
        patch(
            "app.rag.routes.vector_store_service.delete_document",
            return_value=1,
        ),
        TestClient(app, raise_server_exceptions=False) as test_client,
    ):
        test_client.cookies.set(SESSION_COOKIE_NAME, create_dashboard_session())

        upload_response = test_client.post(
            "/documents/upload",
            files={
                "file": (
                    "session_doc.txt",
                    b"Dashboard session upload test.",
                    "text/plain",
                )
            },
        )
        delete_response = test_client.delete(f"/documents/{document_id}")

    assert upload_response.status_code == 201
    assert upload_response.json()["document_id"] == document_id
    assert delete_response.status_code == 200
    assert delete_response.json()["status"] == "deleted"


def test_rag_ask_with_expired_or_invalid_session():
    limiter.reset()
    token = create_dashboard_session()

    with TestClient(app, raise_server_exceptions=False) as test_client:
        test_client.cookies.set(SESSION_COOKIE_NAME, "invalid-token")
        invalid_response = test_client.post(
            "/rag/ask",
            json={"question": "What is RAG?", "limit": 5},
        )

        with patch("app.services.dashboard_auth_service.SESSION_MAX_AGE", -1):
            test_client.cookies.set(SESSION_COOKIE_NAME, token)
            expired_response = test_client.post(
                "/rag/ask",
                json={"question": "What is RAG?", "limit": 5},
            )

    assert invalid_response.status_code == 401
    assert expired_response.status_code == 401


def test_list_documents_empty_collection(rag_client):

    with patch(
        "app.rag.routes.vector_store_service.list_documents",
        return_value=[],
    ):
        response = rag_client.get("/documents")

    assert response.status_code == 200
    data = response.json()
    assert data == {
        "total_documents": 0,
        "skip": 0,
        "limit": 20,
        "has_next": False,
        "has_previous": False,
        "documents": [],
    }


def test_list_documents_multiple_documents_and_pagination(rag_client):

    mock_docs = [
        {
            "document_id": "11111111-1111-1111-1111-111111111111",
            "document_name": "alpha.txt",
            "document_hash": "a" * 64,
            "chunk_count": 4,
        },
        {
            "document_id": "22222222-2222-2222-2222-222222222222",
            "document_name": "beta.pdf",
            "document_hash": "b" * 64,
            "chunk_count": 7,
        },
        {
            "document_id": "33333333-3333-3333-3333-333333333333",
            "document_name": "gamma.txt",
            "document_hash": "c" * 64,
            "chunk_count": 2,
        },
    ]

    with patch(
        "app.rag.routes.vector_store_service.list_documents",
        return_value=mock_docs,
    ):
        page1 = rag_client.get("/documents", params={"skip": 0, "limit": 2})
        page2 = rag_client.get("/documents", params={"skip": 2, "limit": 2})
        invalid_page = rag_client.get("/documents", params={"skip": -1, "limit": 5})

    assert page1.status_code == 200
    assert page1.json() == {
        "total_documents": 3,
        "skip": 0,
        "limit": 2,
        "has_next": True,
        "has_previous": False,
        "documents": mock_docs[:2],
    }

    assert page2.status_code == 200
    assert page2.json() == {
        "total_documents": 3,
        "skip": 2,
        "limit": 2,
        "has_next": False,
        "has_previous": True,
        "documents": mock_docs[2:],
    }

    assert invalid_page.status_code == 422


def test_list_documents_with_dashboard_session_and_missing_auth():

    mock_docs = [
        {
            "document_id": "11111111-1111-1111-1111-111111111111",
            "document_name": "alpha.txt",
            "document_hash": "a" * 64,
            "chunk_count": 3,
        }
    ]

    with (
        patch(
            "app.rag.routes.vector_store_service.list_documents",
            return_value=mock_docs,
        ),
        TestClient(app, raise_server_exceptions=False) as test_client,
    ):
        unauthenticated = test_client.get("/documents")
        test_client.cookies.set(SESSION_COOKIE_NAME, create_dashboard_session())
        authenticated = test_client.get("/documents")

    assert unauthenticated.status_code == 401
    assert authenticated.status_code == 200
    assert authenticated.json()["total_documents"] == 1
    assert authenticated.json()["documents"][0]["chunk_count"] == 3
