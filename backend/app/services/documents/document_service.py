from pathlib import Path
import shutil

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.models.document import Document
import os

from app.rag.bm25_store import (
    remove_document as remove_bm25_document,
    update_document_filename as update_bm25_document_filename,
)
from app.rag.vector_store import collection

UPLOAD_DIR = Path("uploads")


def save_uploaded_file(file: UploadFile) -> str:
    """
    Save uploaded PDF to uploads folder.
    """
    UPLOAD_DIR.mkdir(exist_ok=True)

    file_path = UPLOAD_DIR / file.filename

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return str(file_path)


def create_document(
    db: Session,
    filename: str,
    filepath: str,
    owner_id: int,
    collection_id: int,
    file_type: str = "pdf",
):
    document = Document(
        filename=filename,
        filepath=filepath,
        owner_id=owner_id,
        collection_id=collection_id,
        file_type=file_type,
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return document

def get_documents_by_collection(
    db: Session,
    collection_id: int,
    owner_id: int | None = None,
):
    query = (
        db.query(Document)
        .filter(Document.collection_id == collection_id)
    )

    if owner_id is not None:
        query = query.filter(Document.owner_id == owner_id)

    return (
        query
        .all()
    )


def normalize_renamed_filename(new_filename: str, current_filename: str) -> str:
    cleaned = Path(new_filename.strip()).name
    if not cleaned:
        raise ValueError("Filename is required")

    current_ext = Path(current_filename).suffix.lower()
    new_ext = Path(cleaned).suffix.lower()

    if not new_ext and current_ext:
        cleaned = f"{cleaned}{current_ext}"
    elif current_ext and new_ext != current_ext:
        cleaned = f"{Path(cleaned).stem}{current_ext}"

    return cleaned


def update_document_filename_in_vector_store(
    document_id: int,
    filename: str,
) -> None:
    stored = collection.get(
        where={"document_id": document_id},
        include=["metadatas"],
    )
    ids = stored.get("ids") or []
    metadatas = stored.get("metadatas") or []

    if not ids:
        return

    updated_metadatas = []
    for metadata in metadatas:
        updated = dict(metadata)
        updated["filename"] = filename
        updated_metadatas.append(updated)

    collection.update(ids=ids, metadatas=updated_metadatas)


def rename_document(
    db: Session,
    document_id: int,
    owner_id: int,
    filename: str,
) -> Document | None:
    document = (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.owner_id == owner_id,
        )
        .first()
    )

    if document is None:
        return None

    normalized = normalize_renamed_filename(filename, document.filename)

    if normalized == document.filename:
        return document

    old_path = Path(document.filepath)
    new_path = old_path.parent / normalized

    if new_path.exists() and new_path.resolve() != old_path.resolve():
        raise ValueError("A file with that name already exists")

    if old_path.exists():
        old_path.rename(new_path)

    document.filename = normalized
    document.filepath = str(new_path)

    update_document_filename_in_vector_store(
        document_id=document.id,
        filename=normalized,
    )
    update_bm25_document_filename(
        collection_id=document.collection_id,
        document_id=document.id,
        filename=normalized,
    )

    db.commit()
    db.refresh(document)
    return document


def delete_document(
    db: Session,
    document_id: int,
    owner_id: int | None = None,
):
    query = (
        db.query(Document)
        .filter(Document.id == document_id)
    )

    if owner_id is not None:
        query = query.filter(Document.owner_id == owner_id)

    document = (
        query
        .first()
    )

    if not document:
        return None

    # Delete the physical file
    if os.path.exists(document.filepath):
        os.remove(document.filepath)

    # Delete all embeddings for this document
    collection.delete(
        where={
            "document_id": document.id,
        }
    )

    remove_bm25_document(
        collection_id=document.collection_id,
        document_id=document.id,
    )

    # Delete database record
    db.delete(document)
    db.commit()

    return document