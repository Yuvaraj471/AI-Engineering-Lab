import pytest

from app.rag.services.context_builder_service import (
    ContextBuilderService,
)


@pytest.fixture
def context_builder():
    return ContextBuilderService(
        max_context_chars=100,
        max_context_chunks=3,
    )


def test_build_context_success(context_builder):

    chunks = [
        {
            "document_name": "document1.txt",
            "chunk_index": 0,
            "text": "First relevant chunk.",
            "score": 0.95,
        },
        {
            "document_name": "document2.txt",
            "chunk_index": 1,
            "text": "Second relevant chunk.",
            "score": 0.85,
        },
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert context == ("First relevant chunk.\n\n" "Second relevant chunk.")

    assert len(included_chunks) == 2
    assert included_chunks[0]["document_name"] == "document1.txt"
    assert included_chunks[1]["document_name"] == "document2.txt"


def test_empty_chunks(context_builder):

    context, included_chunks = context_builder.build_context([])

    assert context == ""
    assert included_chunks == []


def test_respects_character_limit(context_builder):

    chunks = [
        {
            "document_name": "document1.txt",
            "chunk_index": 0,
            "text": "A" * 80,
            "score": 0.95,
        },
        {
            "document_name": "document2.txt",
            "chunk_index": 1,
            "text": "B" * 80,
            "score": 0.85,
        },
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert len(context) <= 100
    assert len(included_chunks) == 2


def test_respects_chunk_limit(context_builder):

    chunks = [
        {
            "document_name": f"document{i}.txt",
            "chunk_index": i,
            "text": f"Chunk {i}",
            "score": 0.95 - (i * 0.1),
        }
        for i in range(5)
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert len(included_chunks) == 3
    assert "Chunk 0" in context
    assert "Chunk 1" in context
    assert "Chunk 2" in context
    assert "Chunk 3" not in context


def test_preserves_retrieval_order(context_builder):

    chunks = [
        {
            "document_name": "high.txt",
            "chunk_index": 0,
            "text": "Highest ranked chunk.",
            "score": 0.98,
        },
        {
            "document_name": "medium.txt",
            "chunk_index": 1,
            "text": "Medium ranked chunk.",
            "score": 0.85,
        },
        {
            "document_name": "low.txt",
            "chunk_index": 2,
            "text": "Lowest ranked chunk.",
            "score": 0.70,
        },
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert included_chunks[0]["score"] == 0.98
    assert included_chunks[1]["score"] == 0.85
    assert included_chunks[2]["score"] == 0.70

    assert context.index("Highest") < context.index("Medium")
    assert context.index("Medium") < context.index("Lowest")


def test_truncates_final_chunk(context_builder):

    chunks = [
        {
            "document_name": "document1.txt",
            "chunk_index": 0,
            "text": "A" * 80,
            "score": 0.95,
        },
        {
            "document_name": "document2.txt",
            "chunk_index": 1,
            "text": "B" * 80,
            "score": 0.85,
        },
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert len(context) == 100
    assert len(included_chunks) == 2
    assert len(included_chunks[1]["text"]) == 18


def test_skips_invalid_chunks(context_builder):

    chunks = [
        None,
        {
            "document_name": "empty.txt",
            "chunk_index": 0,
            "text": "   ",
            "score": 0.95,
        },
        {
            "document_name": "invalid.txt",
            "chunk_index": 1,
            "text": None,
            "score": 0.90,
        },
        {
            "document_name": "valid.txt",
            "chunk_index": 2,
            "text": "Valid content.",
            "score": 0.85,
        },
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert context == "Valid content."
    assert len(included_chunks) == 1
    assert included_chunks[0]["document_name"] == "valid.txt"


def test_invalid_character_limit():

    with pytest.raises(ValueError):
        ContextBuilderService(max_context_chars=0)


def test_invalid_chunk_limit():

    with pytest.raises(ValueError):
        ContextBuilderService(max_context_chunks=0)


def test_truncated_chunk_preserves_metadata(context_builder):

    chunks = [
        {
            "document_name": "document1.txt",
            "chunk_index": 0,
            "text": "A" * 80,
            "score": 0.95,
        },
        {
            "document_name": "document2.txt",
            "chunk_index": 1,
            "text": "B" * 80,
            "score": 0.85,
            "custom_metadata": "preserved",
        },
    ]

    context, included_chunks = context_builder.build_context(chunks)

    assert len(context) == 100
    assert included_chunks[1]["custom_metadata"] == "preserved"
    assert included_chunks[1]["text"] == "B" * 18
