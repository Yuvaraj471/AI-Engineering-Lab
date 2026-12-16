from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid5

import pytest
from qdrant_client.models import CountResult, FilterSelector

from app.rag.services.vector_store_service import (
    DOCUMENT_NAMESPACE,
    VectorStoreService,
)


def test_deterministic_document_id():

    document_hash = "a" * 64

    first_id = uuid5(DOCUMENT_NAMESPACE, document_hash)
    second_id = uuid5(DOCUMENT_NAMESPACE, document_hash)

    assert first_id == second_id


def test_deterministic_chunk_id():

    document_id = uuid5(DOCUMENT_NAMESPACE, "a" * 64)

    first_chunk_id = uuid5(document_id, "0")
    second_chunk_id = uuid5(document_id, "0")

    assert first_chunk_id == second_chunk_id


def test_different_chunks_have_different_ids():

    document_id = uuid5(DOCUMENT_NAMESPACE, "a" * 64)

    first_chunk_id = uuid5(document_id, "0")
    second_chunk_id = uuid5(document_id, "1")

    assert first_chunk_id != second_chunk_id


def test_repeated_upload_reuses_same_point_ids():

    service = VectorStoreService.__new__(VectorStoreService)

    service.client = MagicMock()
    service.collection_name = "test_collection"
    service.vector_size = 384

    service.client.count.side_effect = [
        CountResult(count=0),
        CountResult(count=1),
    ]

    chunks = ["AI Engineering Lab document"]
    embeddings = [[0.1] * 384]

    first_ids = service.store_chunks(
        chunks=chunks,
        embeddings=embeddings,
        document_name="test.txt",
        document_id="12345678-1234-5678-1234-567812345678",
        document_hash="a" * 64,
    )

    second_ids = service.store_chunks(
        chunks=chunks,
        embeddings=embeddings,
        document_name="test.txt",
        document_id="12345678-1234-5678-1234-567812345678",
        document_hash="a" * 64,
    )

    assert first_ids == second_ids
    assert service.client.upsert.call_count == 2
    assert service.client.delete.call_count == 1


def test_delete_document_success():

    document_id = "12345678-1234-5678-1234-567812345678"

    service = VectorStoreService.__new__(VectorStoreService)
    service.client = MagicMock()
    service.collection_name = "test_collection"

    service.client.count.return_value = CountResult(count=3)

    deleted_count = service.delete_document(document_id)

    assert deleted_count == 3

    service.client.count.assert_called_once()
    service.client.delete.assert_called_once()

    selector = service.client.delete.call_args.kwargs["points_selector"]

    assert isinstance(selector, FilterSelector)
    assert selector.filter.must[0].key == "document_id"
    assert selector.filter.must[0].match.value == document_id


def test_delete_document_not_found():

    document_id = "12345678-1234-5678-1234-567812345678"

    service = VectorStoreService.__new__(VectorStoreService)
    service.client = MagicMock()
    service.collection_name = "test_collection"

    service.client.count.return_value = CountResult(count=0)

    deleted_count = service.delete_document(document_id)

    assert deleted_count == 0

    service.client.delete.assert_not_called()


def test_delete_document_invalid_id():

    service = VectorStoreService.__new__(VectorStoreService)

    with pytest.raises(ValueError, match="Invalid document ID"):
        service.delete_document("invalid-id")


def test_shorter_document_update_removes_old_vectors():

    service = VectorStoreService.__new__(VectorStoreService)

    service.client = MagicMock()
    service.collection_name = "test_collection"
    service.vector_size = 384

    service.client.count.return_value = CountResult(count=10)

    chunks = [
        "Updated chunk 1",
        "Updated chunk 2",
        "Updated chunk 3",
        "Updated chunk 4",
        "Updated chunk 5",
        "Updated chunk 6",
    ]

    embeddings = [[0.1] * 384 for _ in chunks]

    service.store_chunks(
        chunks=chunks,
        embeddings=embeddings,
        document_name="updated_document.txt",
        document_id="12345678-1234-5678-1234-567812345678",
        document_hash="b" * 64,
    )

    service.client.delete.assert_called_once()
    service.client.upsert.assert_called_once()

    inserted_points = service.client.upsert.call_args.kwargs["points"]

    assert len(inserted_points) == 6

    calls = service.client.method_calls

    assert calls[0][0] == "count"
    assert calls[1][0] == "delete"
    assert calls[2][0] == "upsert"


def test_first_document_upload_does_not_delete_vectors():

    service = VectorStoreService.__new__(VectorStoreService)

    service.client = MagicMock()
    service.collection_name = "test_collection"
    service.vector_size = 384

    service.client.count.return_value = CountResult(count=0)

    service.store_chunks(
        chunks=["New document content"],
        embeddings=[[0.1] * 384],
        document_name="new_document.txt",
        document_id="12345678-1234-5678-1234-567812345678",
        document_hash="c" * 64,
    )

    service.client.delete.assert_not_called()
    service.client.upsert.assert_called_once()


def test_list_documents_empty_collection():

    service = VectorStoreService.__new__(VectorStoreService)
    service.client = MagicMock()
    service.collection_name = "test_collection"

    service.client.collection_exists.return_value = True
    service.client.scroll.return_value = ([], None)

    documents = service.list_documents()

    assert documents == []
    service.client.scroll.assert_called_once()


def test_list_documents_missing_collection():

    service = VectorStoreService.__new__(VectorStoreService)
    service.client = MagicMock()
    service.collection_name = "test_collection"

    service.client.collection_exists.return_value = False

    documents = service.list_documents()

    assert documents == []
    service.client.scroll.assert_not_called()


def test_list_documents_groups_multiple_chunks_across_batches():

    service = VectorStoreService.__new__(VectorStoreService)
    service.client = MagicMock()
    service.collection_name = "test_collection"

    service.client.collection_exists.return_value = True

    doc1 = "11111111-1111-1111-1111-111111111111"
    doc2 = "22222222-2222-2222-2222-222222222222"

    batch_1 = [
        SimpleNamespace(
            payload={
                "document_id": doc2,
                "document_name": "beta.pdf",
                "document_hash": "b" * 64,
            }
        ),
        SimpleNamespace(
            payload={
                "document_id": doc1,
                "document_name": "alpha.txt",
                "document_hash": "a" * 64,
            }
        ),
    ]
    batch_2 = [
        SimpleNamespace(
            payload={
                "document_id": doc1,
                "document_name": "alpha.txt",
                "document_hash": "a" * 64,
            }
        ),
        SimpleNamespace(
            payload={
                "document_id": doc1,
                "document_name": "alpha.txt",
                "document_hash": "a" * 64,
            }
        ),
    ]

    service.client.scroll.side_effect = [
        (batch_1, "cursor-2"),
        (batch_2, None),
    ]

    documents = service.list_documents(batch_size=2)

    assert len(documents) == 2
    assert documents[0] == {
        "document_id": doc1,
        "document_name": "alpha.txt",
        "document_hash": "a" * 64,
        "chunk_count": 3,
    }
    assert documents[1] == {
        "document_id": doc2,
        "document_name": "beta.pdf",
        "document_hash": "b" * 64,
        "chunk_count": 1,
    }
    assert service.client.scroll.call_count == 2
