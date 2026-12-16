import pytest

from app.rag.utils.text_chunker import TextChunker


def test_split_text_success():
    chunker = TextChunker(chunk_size=100, chunk_overlap=20)

    text = "Artificial Intelligence is transforming software engineering. " * 5

    chunks = chunker.split_text(text)

    assert len(chunks) > 1
    assert all(len(chunk) <= 100 for chunk in chunks)
    assert all(chunk.strip() for chunk in chunks)


def test_split_text_empty_input():
    chunker = TextChunker()

    with pytest.raises(ValueError, match="Input text cannot be empty"):
        chunker.split_text("")


def test_split_text_whitespace_input():
    chunker = TextChunker()

    with pytest.raises(ValueError, match="Input text cannot be empty"):
        chunker.split_text("   ")


def test_chunk_overlap_preserved():
    chunker = TextChunker(chunk_size=100, chunk_overlap=20)

    text = "A" * 250

    chunks = chunker.split_text(text)

    assert len(chunks) > 1
    assert chunks[0][-20:] == chunks[1][:20]


def test_chunk_size_validation():
    with pytest.raises(ValueError, match="Chunk size must be greater than zero"):
        TextChunker(chunk_size=0)


def test_negative_overlap_validation():
    with pytest.raises(ValueError, match="Chunk overlap cannot be negative"):
        TextChunker(chunk_size=100, chunk_overlap=-1)


def test_overlap_must_be_smaller_than_chunk_size():
    with pytest.raises(
        ValueError, match="Chunk overlap must be smaller than chunk size"
    ):
        TextChunker(chunk_size=100, chunk_overlap=100)


def test_short_text_returns_single_chunk():
    chunker = TextChunker(chunk_size=100, chunk_overlap=20)

    chunks = chunker.split_text("RAG improves LLM responses.")

    assert len(chunks) == 1
    assert chunks[0] == "RAG improves LLM responses."
