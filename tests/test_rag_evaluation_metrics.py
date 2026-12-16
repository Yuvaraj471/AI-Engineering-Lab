import pytest

from app.rag.evaluation.metrics import (
    mean_reciprocal_rank,
    precision_at_k,
    recall_at_k,
)

# Precision@K tests


def test_precision_at_k_all_relevant():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "doc.txt", "chunk_index": 1},
    ]

    relevant = {("doc.txt", 0), ("doc.txt", 1)}

    assert precision_at_k(retrieved, relevant, k=2) == 1.0


def test_precision_at_k_partially_relevant():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "other.txt", "chunk_index": 1},
        {"document_name": "doc.txt", "chunk_index": 2},
    ]

    relevant = {("doc.txt", 0)}

    assert precision_at_k(retrieved, relevant, k=3) == pytest.approx(1 / 3)


def test_precision_at_k_no_relevant_chunks():
    retrieved = [
        {"document_name": "other.txt", "chunk_index": 0},
    ]

    relevant = {("doc.txt", 0)}

    assert precision_at_k(retrieved, relevant, k=1) == 0.0


def test_precision_at_k_limits_results():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "other.txt", "chunk_index": 1},
        {"document_name": "doc.txt", "chunk_index": 2},
    ]

    relevant = {("doc.txt", 0)}

    assert precision_at_k(retrieved, relevant, k=1) == 1.0


def test_precision_at_k_empty_results():
    assert precision_at_k([], {("doc.txt", 0)}, k=5) == 0.0


def test_precision_at_k_invalid_k():
    with pytest.raises(ValueError, match="K must be greater than zero"):
        precision_at_k([], set(), k=0)


# Recall@K tests


def test_recall_at_k_all_relevant():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "doc.txt", "chunk_index": 1},
    ]

    relevant = {("doc.txt", 0), ("doc.txt", 1)}

    assert recall_at_k(retrieved, relevant, k=2) == 1.0


def test_recall_at_k_partially_relevant():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "other.txt", "chunk_index": 1},
    ]

    relevant = {
        ("doc.txt", 0),
        ("doc.txt", 1),
        ("doc.txt", 2),
    }

    assert recall_at_k(retrieved, relevant, k=2) == pytest.approx(1 / 3)


def test_recall_at_k_no_relevant_chunks():
    retrieved = [
        {"document_name": "other.txt", "chunk_index": 0},
    ]

    relevant = {("doc.txt", 0)}

    assert recall_at_k(retrieved, relevant, k=1) == 0.0


def test_recall_at_k_limits_results():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "doc.txt", "chunk_index": 1},
        {"document_name": "doc.txt", "chunk_index": 2},
    ]

    relevant = {
        ("doc.txt", 0),
        ("doc.txt", 1),
        ("doc.txt", 2),
    }

    assert recall_at_k(retrieved, relevant, k=2) == pytest.approx(2 / 3)


def test_recall_at_k_empty_results():
    assert recall_at_k([], {("doc.txt", 0)}, k=5) == 0.0


def test_recall_at_k_empty_relevant_chunks():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
    ]

    assert recall_at_k(retrieved, set(), k=1) == 0.0


def test_recall_at_k_invalid_k():
    with pytest.raises(ValueError, match="K must be greater than zero"):
        recall_at_k([], set(), k=0)


# Mean Reciprocal Rank tests


def test_mrr_first_result_relevant():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
        {"document_name": "other.txt", "chunk_index": 1},
    ]

    relevant = {("doc.txt", 0)}

    assert mean_reciprocal_rank(retrieved, relevant, k=2) == 1.0


def test_mrr_second_result_relevant():
    retrieved = [
        {"document_name": "other.txt", "chunk_index": 0},
        {"document_name": "doc.txt", "chunk_index": 1},
    ]

    relevant = {("doc.txt", 1)}

    assert mean_reciprocal_rank(retrieved, relevant, k=2) == 0.5


def test_mrr_third_result_relevant():
    retrieved = [
        {"document_name": "other.txt", "chunk_index": 0},
        {"document_name": "other.txt", "chunk_index": 1},
        {"document_name": "doc.txt", "chunk_index": 2},
    ]

    relevant = {("doc.txt", 2)}

    assert mean_reciprocal_rank(retrieved, relevant, k=3) == pytest.approx(1 / 3)


def test_mrr_no_relevant_results():
    retrieved = [
        {"document_name": "other.txt", "chunk_index": 0},
    ]

    relevant = {("doc.txt", 0)}

    assert mean_reciprocal_rank(retrieved, relevant, k=1) == 0.0


def test_mrr_empty_results():
    assert mean_reciprocal_rank([], {("doc.txt", 0)}, k=5) == 0.0


def test_mrr_empty_relevant_chunks():
    retrieved = [
        {"document_name": "doc.txt", "chunk_index": 0},
    ]

    assert mean_reciprocal_rank(retrieved, set(), k=1) == 0.0


def test_mrr_invalid_k():
    with pytest.raises(ValueError, match="K must be greater than zero"):
        mean_reciprocal_rank([], set(), k=0)


def test_mrr_ignores_relevant_results_after_k():
    retrieved = [
        {"document_name": "other.txt", "chunk_index": 0},
        {"document_name": "other.txt", "chunk_index": 1},
        {"document_name": "doc.txt", "chunk_index": 2},
    ]

    relevant = {("doc.txt", 2)}

    assert mean_reciprocal_rank(retrieved, relevant, k=2) == 0.0
