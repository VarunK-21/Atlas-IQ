from datetime import datetime
import os

from sqlalchemy.orm import Session

from app.models.document import Document
from app.rag.bm25_store import remove_document as remove_bm25_document
from app.rag.extractors import extract_segments
from app.rag.file_types import (
    FILE_TYPE_LABELS,
    detect_file_type,
    get_mime_type,
)
from app.rag.ingest import ingest_document
from app.rag.vector_store import collection


def resolve_document_file_type(document: Document) -> str:
    if document.file_type:
        return document.file_type

    return detect_file_type(document.filename) or "pdf"


def get_document_segment_count(document: Document) -> int:
    file_type = resolve_document_file_type(document)

    if not os.path.exists(document.filepath):
        return 0

    try:
        return len(extract_segments(document.filepath, file_type))
    except Exception:
        return 0


def serialize_document(
    document: Document,
    related_chat_count: int = 0,
) -> dict:
    file_type = resolve_document_file_type(document)
    file_size_bytes = 0
    uploaded_at = None
    segment_count = 0

    if os.path.exists(document.filepath):
        file_size_bytes = os.path.getsize(document.filepath)
        uploaded_at = datetime.utcfromtimestamp(
            os.path.getmtime(document.filepath),
        ).isoformat()
        segment_count = get_document_segment_count(document)

    return {
        "id": document.id,
        "filename": document.filename,
        "filepath": document.filepath,
        "owner_id": document.owner_id,
        "collection_id": document.collection_id,
        "file_type": file_type,
        "file_type_label": FILE_TYPE_LABELS.get(file_type, file_type.upper()),
        "mime_type": get_mime_type(file_type),
        "page_count": segment_count,
        "segment_count": segment_count,
        "file_size_bytes": file_size_bytes,
        "uploaded_at": uploaded_at,
        "embedding_model": "all-MiniLM-L6-v2",
        "related_chat_count": related_chat_count,
    }


def get_document_content(document: Document) -> dict:
    file_type = resolve_document_file_type(document)

    if not os.path.exists(document.filepath):
        return {
            "file_type": file_type,
            "segments": [],
        }

    segments = extract_segments(document.filepath, file_type)

    return {
        "file_type": file_type,
        "segments": [
            {
                "page": segment.page,
                "location": segment.location,
                "text": segment.text,
            }
            for segment in segments
        ],
    }


def get_owned_document(
    db: Session,
    document_id: int,
    owner_id: int,
) -> Document | None:
    return (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.owner_id == owner_id,
        )
        .first()
    )


def reindex_document(
    db: Session,
    document_id: int,
    owner_id: int,
) -> tuple[Document | None, int]:
    document = get_owned_document(
        db=db,
        document_id=document_id,
        owner_id=owner_id,
    )

    if document is None:
        return None, 0

    collection.delete(
        where={
            "document_id": document.id,
        }
    )

    remove_bm25_document(
        collection_id=document.collection_id,
        document_id=document.id,
    )

    file_type = resolve_document_file_type(document)
    chunks_created = ingest_document(
        file_path=document.filepath,
        document_id=document.id,
        collection_id=document.collection_id,
        owner_id=document.owner_id,
        filename=document.filename,
        file_type=file_type,
    )

    return document, chunks_created
