from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.rag.evaluation.dataset import EVALUATION_DATASET
from app.rate_limiter import limiter
from app.services.dashboard_auth_service import create_dashboard_session
from app.services.dashboard_session_service import SESSION_COOKIE_NAME


@pytest.fixture
def eval_api_client():
    limiter.reset()

    with TestClient(
        app,
        raise_server_exceptions=False,
        headers={"X-API-Key": settings.API_SECRET_KEY.get_secret_value()},
    ) as test_client:
        yield test_client

    limiter.reset()


def test_get_evaluation_dataset_with_api_key(eval_api_client):
    response = eval_api_client.get("/evaluation/dataset")

    assert response.status_code == 200
    data = response.json()
    assert data["total_samples"] == len(EVALUATION_DATASET)
    assert len(data["samples"]) == len(EVALUATION_DATASET)
    assert data["samples"][0]["index"] == 0
    assert data["samples"][0]["question"] == EVALUATION_DATASET[0]["question"]
    assert data["samples"][0]["relevant_chunks"] == [
        {"document_name": "test_document.txt", "chunk_index": 0}
    ]


def test_get_evaluation_dataset_with_dashboard_session():
    limiter.reset()

    with TestClient(app, raise_server_exceptions=False) as test_client:
        test_client.cookies.set(SESSION_COOKIE_NAME, create_dashboard_session())
        response = test_client.get("/api/v1/evaluation/dataset")

    assert response.status_code == 200
    assert response.json()["total_samples"] == len(EVALUATION_DATASET)


def test_evaluation_endpoints_reject_missing_and_invalid_auth():
    limiter.reset()
    token = create_dashboard_session()

    with TestClient(app, raise_server_exceptions=False) as test_client:
        missing_dataset = test_client.get("/evaluation/dataset")
        missing_run = test_client.post("/evaluation/run", json={"k": 5})

        test_client.cookies.set(SESSION_COOKIE_NAME, "bad-cookie")
        invalid_run = test_client.post("/evaluation/run", json={"k": 5})

        with patch("app.services.dashboard_auth_service.SESSION_MAX_AGE", -1):
            test_client.cookies.set(SESSION_COOKIE_NAME, token)
            expired_dataset = test_client.get("/evaluation/dataset")

    assert missing_dataset.status_code == 401
    assert missing_run.status_code == 401
    assert invalid_run.status_code == 401
    assert expired_dataset.status_code == 401


def test_run_evaluation_full_success(eval_api_client):
    retrieved_chunks = [
        {
            "document_name": "other.txt",
            "chunk_index": 1,
            "text": "Distractor chunk.",
            "score": 0.85,
        },
        {
            "document_name": "test_document.txt",
            "chunk_index": 0,
            "text": "Relevant chunk explaining AI and RAG.",
            "score": 0.92,
        },
    ]

    with (
        patch(
            "app.rag.evaluation.service.retrieval_service.search",
            return_value=retrieved_chunks,
        ),
        patch(
            "app.rag.evaluation.service.generate_rag_response",
            new_callable=AsyncMock,
            return_value="Generated grounded RAG answer.",
        ),
        patch(
            "app.rag.evaluation.service.evaluate_answer_relevance",
            new_callable=AsyncMock,
            return_value={"relevance_score": 0.9, "status": "success"},
        ),
        patch(
            "app.rag.evaluation.service.evaluate_answer_faithfulness",
            new_callable=AsyncMock,
            return_value={"faithfulness_score": 0.8, "status": "success"},
        ),
    ):
        response = eval_api_client.post(
            "/evaluation/run",
            json={"k": 2, "include_quality_scores": True},
        )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"

    summary = data["summary"]
    assert summary["total_samples"] == len(EVALUATION_DATASET)
    assert summary["k"] == 2
    assert summary["avg_precision_at_k"] == 0.5
    assert summary["avg_recall_at_k"] == 1.0
    assert summary["avg_mrr"] == 0.5
    assert summary["avg_relevance_score"] == 0.9
    assert summary["avg_faithfulness_score"] == 0.8
    assert summary["relevance_evaluated_count"] == len(EVALUATION_DATASET)
    assert summary["faithfulness_evaluated_count"] == len(EVALUATION_DATASET)

    sample0 = data["results"][0]
    assert sample0["precision_at_k"] == 0.5
    assert sample0["recall_at_k"] == 1.0
    assert sample0["mean_reciprocal_rank"] == 0.5
    assert sample0["relevance_score"] == 0.9
    assert sample0["faithfulness_score"] == 0.8
    assert sample0["relevance_status"] == "evaluated"
    assert sample0["faithfulness_status"] == "evaluated"
    assert sample0["generated_answer"] == "Generated grounded RAG answer."


def test_run_evaluation_retrieval_only_skips_quality_scores(eval_api_client):
    retrieved_chunks = [
        {
            "document_name": "test_document.txt",
            "chunk_index": 0,
            "text": "Relevant chunk.",
            "score": 0.95,
        }
    ]

    with (
        patch(
            "app.rag.evaluation.service.retrieval_service.search",
            return_value=retrieved_chunks,
        ),
        patch(
            "app.rag.evaluation.service.generate_rag_response",
            new_callable=AsyncMock,
        ) as mock_generate,
    ):
        response = eval_api_client.post(
            "/evaluation/run",
            json={"k": 1, "include_quality_scores": False, "sample_indices": [0, 2]},
        )

    assert response.status_code == 200
    mock_generate.assert_not_awaited()

    data = response.json()
    summary = data["summary"]
    assert summary["total_samples"] == 2
    assert summary["avg_precision_at_k"] == 1.0
    assert summary["avg_recall_at_k"] == 1.0
    assert summary["avg_mrr"] == 1.0
    assert summary["avg_relevance_score"] is None
    assert summary["avg_faithfulness_score"] is None
    assert summary["relevance_evaluated_count"] == 0
    assert summary["faithfulness_evaluated_count"] == 0

    assert [r["index"] for r in data["results"]] == [0, 2]
    assert data["results"][0]["relevance_status"] == "skipped"
    assert data["results"][0]["faithfulness_status"] == "skipped"


def test_run_evaluation_empty_retrieval_keeps_quality_unavailable(eval_api_client):
    with patch(
        "app.rag.evaluation.service.retrieval_service.search",
        return_value=[],
    ):
        response = eval_api_client.post(
            "/evaluation/run",
            json={"k": 5, "include_quality_scores": True},
        )

    assert response.status_code == 200
    data = response.json()
    summary = data["summary"]
    assert summary["avg_precision_at_k"] == 0.0
    assert summary["avg_recall_at_k"] == 0.0
    assert summary["avg_mrr"] == 0.0
    assert summary["avg_relevance_score"] is None
    assert summary["avg_faithfulness_score"] is None

    for item in data["results"]:
        assert item["retrieved_count"] == 0
        assert item["relevance_score"] is None
        assert item["faithfulness_score"] is None
        assert item["relevance_status"] == "unavailable"
        assert item["faithfulness_status"] == "unavailable"


def test_run_evaluation_handles_partial_judge_failure(eval_api_client):
    retrieved_chunks = [
        {
            "document_name": "test_document.txt",
            "chunk_index": 0,
            "text": "Relevant chunk.",
            "score": 0.91,
        }
    ]

    with (
        patch(
            "app.rag.evaluation.service.retrieval_service.search",
            return_value=retrieved_chunks,
        ),
        patch(
            "app.rag.evaluation.service.generate_rag_response",
            new_callable=AsyncMock,
            return_value="Generated answer.",
        ),
        patch(
            "app.rag.evaluation.service.evaluate_answer_relevance",
            new_callable=AsyncMock,
            return_value={"relevance_score": 0.85, "status": "success"},
        ),
        patch(
            "app.rag.evaluation.service.evaluate_answer_faithfulness",
            new_callable=AsyncMock,
            side_effect=RuntimeError("Gemini judge timeout"),
        ),
    ):
        response = eval_api_client.post(
            "/evaluation/run",
            json={"k": 1, "sample_indices": [0]},
        )

    assert response.status_code == 200
    data = response.json()
    summary = data["summary"]
    assert summary["avg_relevance_score"] == 0.85
    assert summary["avg_faithfulness_score"] is None
    assert summary["relevance_evaluated_count"] == 1
    assert summary["faithfulness_evaluated_count"] == 0

    item = data["results"][0]
    assert item["relevance_score"] == 0.85
    assert item["relevance_status"] == "evaluated"
    assert item["faithfulness_score"] is None
    assert item["faithfulness_status"] == "unavailable"
    assert "Faithfulness scoring unavailable" in item["quality_note"]


def test_run_evaluation_validates_inputs_and_handles_retrieval_error(eval_api_client):
    bad_k = eval_api_client.post("/evaluation/run", json={"k": 0})
    bad_index = eval_api_client.post(
        "/evaluation/run",
        json={"k": 3, "sample_indices": [999]},
    )
    empty_indices = eval_api_client.post(
        "/evaluation/run",
        json={"k": 3, "sample_indices": []},
    )
    duplicate_indices = eval_api_client.post(
        "/evaluation/run",
        json={"k": 3, "sample_indices": [0, 0]},
    )

    assert bad_k.status_code == 422
    assert bad_index.status_code == 400
    assert empty_indices.status_code == 400
    assert duplicate_indices.status_code == 400

    with patch(
        "app.rag.evaluation.service.retrieval_service.search",
        side_effect=RuntimeError("Qdrant connection error"),
    ):
        server_error = eval_api_client.post(
            "/evaluation/run",
            json={"k": 3, "sample_indices": [0]},
        )

    assert server_error.status_code == 500
    assert server_error.json()["detail"] == "Evaluation execution failed."


def test_run_evaluation_with_dashboard_session():
    limiter.reset()

    with (
        patch(
            "app.rag.evaluation.service.retrieval_service.search",
            return_value=[],
        ),
        TestClient(app, raise_server_exceptions=False) as test_client,
    ):
        test_client.cookies.set(SESSION_COOKIE_NAME, create_dashboard_session())
        response = test_client.post(
            "/evaluation/run",
            json={"k": 3, "include_quality_scores": False, "sample_indices": [0]},
        )

    assert response.status_code == 200
    assert response.json()["summary"]["total_samples"] == 1
