from app.core.config import settings
from app.rag.bm25_store import bm25_search
from app.rag.embeddings import get_embedding
from app.rag.reranker import rerank_chunks
from app.rag.vector_store import collection


def _chunk_key(chunk: dict) -> str:
    return (
        f"{chunk.get('document_id')}:"
        f"{chunk.get('chunk')}:"
        f"{chunk.get('page')}:"
        f"{chunk.get('filename')}"
    )


def _format_result(content: str, metadata: dict, index: int) -> dict:
    return {
        "content": content,
        "filename": metadata.get("filename", "Unknown"),
        "page": metadata.get("page", 0),
        "chunk": metadata.get("chunk", index),
        "document_id": metadata.get("document_id", 0),
        "file_type": metadata.get("file_type", "pdf"),
        "location": metadata.get("location", ""),
    }


def vector_search(
    query: str,
    collection_id: int,
    k: int,
) -> list[dict]:
    embedding = get_embedding(query)

    results = collection.query(
        query_embeddings=[embedding],
        n_results=k,
        where={
            "collection_id": collection_id,
        },
    )

    documents = results["documents"][0] if results["documents"] else []
    metadatas = results["metadatas"][0] if results["metadatas"] else []

    return [
        _format_result(
            content,
            metadatas[index] if index < len(metadatas) else {},
            index,
        )
        for index, content in enumerate(documents)
    ]


def _reciprocal_rank_fusion(
    *result_lists: list[dict],
    rrf_k: int = 60,
) -> list[dict]:
    scores: dict[str, float] = {}
    chunks_by_key: dict[str, dict] = {}

    for results in result_lists:
        for rank, chunk in enumerate(results):
            key = _chunk_key(chunk)
            chunks_by_key[key] = chunk
            scores[key] = scores.get(key, 0.0) + (1.0 / (rrf_k + rank + 1))

    ranked_keys = sorted(
        scores.keys(),
        key=lambda key: scores[key],
        reverse=True,
    )

    return [chunks_by_key[key] for key in ranked_keys]


def search(
    query: str,
    collection_id: int,
    k: int | None = None,
):
    top_k = k or settings.RETRIEVAL_TOP_K
    candidate_k = settings.RETRIEVAL_CANDIDATE_K

    vector_results = vector_search(
        query=query,
        collection_id=collection_id,
        k=candidate_k,
    )

    if settings.HYBRID_SEARCH_ENABLED:
        keyword_results = bm25_search(
            query=query,
            collection_id=collection_id,
            k=candidate_k,
        )
        merged = _reciprocal_rank_fusion(
            vector_results,
            keyword_results,
        )[:candidate_k]
    else:
        merged = vector_results

    if settings.RERANK_ENABLED and merged:
        return rerank_chunks(
            query=query,
            chunks=merged,
            top_k=top_k,
        )

    return merged[:top_k]
