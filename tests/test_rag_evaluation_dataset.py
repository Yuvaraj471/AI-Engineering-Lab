import pytest

from app.rag.evaluation.dataset import EVALUATION_DATASET
from app.rag.evaluation.metrics import (
    mean_reciprocal_rank,
    precision_at_k,
    recall_at_k,
)


def test_evaluation_dataset_is_not_empty():

    assert len(EVALUATION_DATASET) > 0


def test_evaluation_dataset_has_required_fields():

    for sample in EVALUATION_DATASET:

        assert "question" in sample
        assert "relevant_chunks" in sample

        assert isinstance(sample["question"], str)
        assert sample["question"].strip()

        assert isinstance(sample["relevant_chunks"], list)
        assert sample["relevant_chunks"]


def test_evaluation_dataset_has_valid_chunk_identifiers():

    for sample in EVALUATION_DATASET:

        for chunk_id in sample["relevant_chunks"]:

            assert isinstance(chunk_id, tuple)
            assert len(chunk_id) == 2

            document_name, chunk_index = chunk_id

            assert isinstance(document_name, str)
            assert document_name.strip()

            assert isinstance(chunk_index, int)
            assert chunk_index >= 0


@pytest.mark.parametrize(
    "sample",
    EVALUATION_DATASET,
)
def test_dataset_sample_retrieval_metrics(sample):

    retrieved_chunks = [
        {
            "document_name": "test_document.txt",
            "chunk_index": 0,
            "text": "Sample evaluation content.",
            "score": 0.95,
        }
    ]

    relevant_chunks = sample["relevant_chunks"]

    precision = precision_at_k(
        retrieved_chunks,
        relevant_chunks,
        k=1,
    )

    recall = recall_at_k(
        retrieved_chunks,
        relevant_chunks,
        k=1,
    )

    mrr = mean_reciprocal_rank(
        retrieved_chunks,
        relevant_chunks,
        k=1,
    )

    assert 0.0 <= precision <= 1.0
    assert 0.0 <= recall <= 1.0
    assert 0.0 <= mrr <= 1.0
