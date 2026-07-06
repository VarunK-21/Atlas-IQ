from app.core.config import settings

_reranker = None


def _get_reranker():
    global _reranker

    if _reranker is None:
        from sentence_transformers import CrossEncoder

        _reranker = CrossEncoder(settings.RERANK_MODEL)

    return _reranker


def rerank_chunks(
    query: str,
    chunks: list[dict],
    top_k: int,
) -> list[dict]:
    if not chunks:
        return []

    reranker = _get_reranker()
    pairs = [[query, chunk["content"]] for chunk in chunks]
    scores = reranker.predict(pairs)

    ranked = sorted(
        zip(chunks, scores),
        key=lambda item: item[1],
        reverse=True,
    )

    return [chunk for chunk, _score in ranked[:top_k]]
