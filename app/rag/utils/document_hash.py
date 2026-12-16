import hashlib


def generate_document_hash(content: str) -> str:
    """Generate a SHA-256 hash for document content."""

    if not content or not content.strip():
        raise ValueError("Document content cannot be empty")

    return hashlib.sha256(content.encode("utf-8")).hexdigest()
