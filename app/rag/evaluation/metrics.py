def precision_at_k(
    retrieved_chunks: list[dict],
    relevant_chunks: set[tuple[str, int]] | list[tuple[str, int]],
    k: int = 5,
) -> float:

    if k <= 0:
        raise ValueError("K must be greater than zero")

    relevant_set = set(relevant_chunks)
    top_k_chunks = retrieved_chunks[:k]

    retrieved_ids = [
        (
            chunk.get("document_name"),
            chunk.get("chunk_index"),
        )
        for chunk in top_k_chunks
    ]

    relevant_count = sum(chunk_id in relevant_set for chunk_id in retrieved_ids)

    return relevant_count / k


def recall_at_k(
    retrieved_chunks: list[dict],
    relevant_chunks: set[tuple[str, int]] | list[tuple[str, int]],
    k: int = 5,
) -> float:

    if k <= 0:
        raise ValueError("K must be greater than zero")

    relevant_set = set(relevant_chunks)

    if not relevant_set:
        return 0.0

    top_k_chunks = retrieved_chunks[:k]

    retrieved_ids = {
        (
            chunk.get("document_name"),
            chunk.get("chunk_index"),
        )
        for chunk in top_k_chunks
    }

    relevant_count = len(retrieved_ids.intersection(relevant_set))

    return relevant_count / len(relevant_set)


def mean_reciprocal_rank(
    retrieved_chunks: list[dict],
    relevant_chunks: set[tuple[str, int]] | list[tuple[str, int]],
    k: int = 5,
) -> float:

    if k <= 0:
        raise ValueError("K must be greater than zero")

    relevant_set = set(relevant_chunks)

    if not relevant_set:
        return 0.0

    for rank, chunk in enumerate(retrieved_chunks[:k], start=1):

        chunk_id = (
            chunk.get("document_name"),
            chunk.get("chunk_index"),
        )

        if chunk_id in relevant_set:
            return 1 / rank

    return 0.0
