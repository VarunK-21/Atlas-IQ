import json
from pathlib import Path

from rank_bm25 import BM25Okapi

from app.rag.vector_store import collection

INDEX_DIR = Path("bm25_indexes")


def _index_path(collection_id: int) -> Path:
    INDEX_DIR.mkdir(exist_ok=True)
    return INDEX_DIR / f"collection_{collection_id}.json"


def _load_index(collection_id: int) -> dict:
    path = _index_path(collection_id)
    if not path.exists():
        return {"ids": [], "documents": [], "metadatas": []}

    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _save_index(collection_id: int, payload: dict) -> None:
    path = _index_path(collection_id)
    with path.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle)


def _tokenize(text: str) -> list[str]:
    return text.lower().split()


def rebuild_index_from_chroma(collection_id: int) -> dict:
    stored = collection.get(
        where={"collection_id": collection_id},
        include=["documents", "metadatas"],
    )

    payload = {
        "ids": stored.get("ids") or [],
        "documents": stored.get("documents") or [],
        "metadatas": stored.get("metadatas") or [],
    }
    _save_index(collection_id, payload)
    return payload


def ensure_index(collection_id: int) -> dict:
    payload = _load_index(collection_id)
    if payload["documents"]:
        return payload

    return rebuild_index_from_chroma(collection_id)


def add_chunks(
    collection_id: int,
    ids: list[str],
    documents: list[str],
    metadatas: list[dict],
) -> None:
    payload = ensure_index(collection_id)
    payload["ids"].extend(ids)
    payload["documents"].extend(documents)
    payload["metadatas"].extend(metadatas)
    _save_index(collection_id, payload)


def update_document_filename(
    collection_id: int,
    document_id: int,
    filename: str,
) -> None:
    payload = ensure_index(collection_id)
    for index, metadata in enumerate(payload["metadatas"]):
        if metadata.get("document_id") == document_id:
            payload["metadatas"][index]["filename"] = filename
    _save_index(collection_id, payload)


def remove_document(collection_id: int, document_id: int) -> None:
    payload = ensure_index(collection_id)
    kept = [
        (chunk_id, document, metadata)
        for chunk_id, document, metadata in zip(
            payload["ids"],
            payload["documents"],
            payload["metadatas"],
        )
        if metadata.get("document_id") != document_id
    ]

    if kept:
        ids, documents, metadatas = zip(*kept)
        payload = {
            "ids": list(ids),
            "documents": list(documents),
            "metadatas": list(metadatas),
        }
    else:
        payload = {"ids": [], "documents": [], "metadatas": []}

    _save_index(collection_id, payload)


def bm25_search(
    query: str,
    collection_id: int,
    k: int = 10,
) -> list[dict]:
    payload = ensure_index(collection_id)
    documents = payload["documents"]
    metadatas = payload["metadatas"]

    if not documents:
        return []

    bm25 = BM25Okapi([_tokenize(document) for document in documents])
    scores = bm25.get_scores(_tokenize(query))
    ranked_indices = sorted(
        range(len(scores)),
        key=lambda index: scores[index],
        reverse=True,
    )[:k]

    results = []
    for index in ranked_indices:
        if scores[index] <= 0:
            continue

        metadata = metadatas[index] if index < len(metadatas) else {}
        results.append(
            {
                "content": documents[index],
                "filename": metadata.get("filename", "Unknown"),
                "page": metadata.get("page", 0),
                "chunk": metadata.get("chunk", index),
                "document_id": metadata.get("document_id", 0),
            }
        )

    return results
