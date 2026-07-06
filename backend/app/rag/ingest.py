import uuid

from app.rag.bm25_store import add_chunks
from app.rag.chunking import split_text
from app.rag.embeddings import get_embedding
from app.rag.extractors import extract_segments
from app.rag.vector_store import collection


def ingest_document(
    file_path: str,
    document_id: int,
    collection_id: int,
    owner_id: int,
    filename: str,
    file_type: str,
) -> int:
    segments = extract_segments(file_path, file_type)

    ids: list[str] = []
    documents: list[str] = []
    embeddings: list[list[float]] = []
    metadatas: list[dict] = []
    chunk_index = 0

    for segment in segments:
        for chunk in split_text(segment.text):
            ids.append(str(uuid.uuid4()))
            documents.append(chunk)
            embeddings.append(get_embedding(chunk))
            metadatas.append(
                {
                    "document_id": document_id,
                    "collection_id": collection_id,
                    "owner_id": owner_id,
                    "filename": filename,
                    "file_type": file_type,
                    "page": segment.page,
                    "location": segment.location,
                    "chunk": chunk_index,
                }
            )
            chunk_index += 1

    if not documents:
        return 0

    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas,
    )

    add_chunks(
        collection_id=collection_id,
        ids=ids,
        documents=documents,
        metadatas=metadatas,
    )

    return len(documents)


def ingest_pdf(
    pdf_path: str,
    document_id: int,
    collection_id: int,
    owner_id: int,
    filename: str,
) -> int:
    return ingest_document(
        file_path=pdf_path,
        document_id=document_id,
        collection_id=collection_id,
        owner_id=owner_id,
        filename=filename,
        file_type="pdf",
    )
