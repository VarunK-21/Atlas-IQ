from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, status

from fastapi.responses import FileResponse

from sqlalchemy.orm import Session

import os



from app.auth.oauth2 import get_current_user

from app.database.database import get_db

from app.models.collection import Collection

from app.models.document import Document

from app.models.user import User

from app.services.documents.document_service import (

    save_uploaded_file,

    create_document,

    get_documents_by_collection,

    rename_document,

    delete_document as delete_document_service,

)

from app.services.chat_document_service import get_related_chat_counts, get_related_chats

from app.services.documents.document_metadata import (

    get_document_content,

    get_owned_document,

    reindex_document,

    resolve_document_file_type,

    serialize_document,

)

from app.schemas.document import DocumentUpdate, RelatedChatResponse

from app.rag.file_types import SUPPORTED_EXTENSIONS, detect_file_type, get_mime_type

from app.rag.ingest import ingest_document



router = APIRouter(

    prefix="/documents",

    tags=["Documents"],

)





def ensure_collection_owner(

    db: Session,

    collection_id: int,

    owner_id: int,

):

    collection = (

        db.query(Collection)

        .filter(

            Collection.id == collection_id,

            Collection.owner_id == owner_id,

        )

        .first()

    )



    if collection is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Collection not found",

        )



    return collection





@router.post("/upload")

def upload_document(

    file: UploadFile = File(...),

    collection_id: int = 1,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    ensure_collection_owner(

        db=db,

        collection_id=collection_id,

        owner_id=current_user.id,

    )



    if not file.filename:

        raise HTTPException(

            status_code=status.HTTP_400_BAD_REQUEST,

            detail="Filename is required",

        )



    file_type = detect_file_type(file.filename, file.content_type)

    if file_type is None:

        supported = ", ".join(SUPPORTED_EXTENSIONS)

        raise HTTPException(

            status_code=status.HTTP_400_BAD_REQUEST,

            detail=f"Unsupported file type. Supported extensions: {supported}",

        )



    file_path = save_uploaded_file(file)



    document = create_document(

        db=db,

        filename=file.filename,

        filepath=file_path,

        owner_id=current_user.id,

        collection_id=collection_id,

        file_type=file_type,

    )



    try:

        chunks = ingest_document(

            file_path=file_path,

            document_id=document.id,

            collection_id=collection_id,

            owner_id=current_user.id,

            filename=file.filename,

            file_type=file_type,

        )

    except Exception as exc:

        delete_document_service(

            db=db,

            document_id=document.id,

            owner_id=current_user.id,

        )

        raise HTTPException(

            status_code=status.HTTP_400_BAD_REQUEST,

            detail=f"Could not index document: {exc}",

        ) from exc



    return {

        "message": "Document uploaded successfully",

        "document_id": document.id,

        "file_type": file_type,

        "chunks_created": chunks,

    }





@router.get("/collection/{collection_id}")

def get_collection_documents(

    collection_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    ensure_collection_owner(

        db=db,

        collection_id=collection_id,

        owner_id=current_user.id,

    )



    documents = get_documents_by_collection(

        db=db,

        collection_id=collection_id,

        owner_id=current_user.id,

    )



    document_ids = [document.id for document in documents]

    related_counts = get_related_chat_counts(

        db=db,

        document_ids=document_ids,

        owner_id=current_user.id,

    )



    return [

        serialize_document(

            document,

            related_chat_count=related_counts.get(document.id, 0),

        )

        for document in documents

    ]





@router.get("/{document_id}")

def get_document(

    document_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    document = get_owned_document(

        db=db,

        document_id=document_id,

        owner_id=current_user.id,

    )



    if document is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document not found",

        )



    return serialize_document(document)





@router.patch("/{document_id}")

def rename_uploaded_document(

    document_id: int,

    payload: DocumentUpdate,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    try:

        document = rename_document(

            db=db,

            document_id=document_id,

            owner_id=current_user.id,

            filename=payload.filename,

        )

    except ValueError as exc:

        raise HTTPException(

            status_code=status.HTTP_400_BAD_REQUEST,

            detail=str(exc),

        ) from exc



    if document is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document not found",

        )



    return serialize_document(document)





@router.get("/{document_id}/content")

def get_document_search_content(

    document_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    document = get_owned_document(

        db=db,

        document_id=document_id,

        owner_id=current_user.id,

    )



    if document is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document not found",

        )



    return get_document_content(document)





@router.get(

    "/{document_id}/related-chats",

    response_model=list[RelatedChatResponse],

)

def get_document_related_chats(

    document_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    document = get_owned_document(

        db=db,

        document_id=document_id,

        owner_id=current_user.id,

    )



    if document is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document not found",

        )



    return get_related_chats(

        db=db,

        document_id=document_id,

        owner_id=current_user.id,

    )





@router.post("/{document_id}/reindex")

def reindex_uploaded_document(

    document_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    document, chunks_created = reindex_document(

        db=db,

        document_id=document_id,

        owner_id=current_user.id,

    )



    if document is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document not found",

        )



    return {

        "message": "Document re-indexed successfully",

        "document_id": document.id,

        "chunks_created": chunks_created,

    }





@router.get("/{document_id}/file")

def get_document_file(

    document_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    document = (

        db.query(Document)

        .filter(

            Document.id == document_id,

            Document.owner_id == current_user.id,

        )

        .first()

    )



    if document is None:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document not found",

        )



    if not os.path.exists(document.filepath):

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Document file not found on disk",

        )



    file_type = resolve_document_file_type(document)



    return FileResponse(

        path=document.filepath,

        media_type=get_mime_type(file_type),

        filename=document.filename,

        headers={

            "Content-Disposition": f'inline; filename="{document.filename}"',

        },

    )





@router.delete("/{document_id}")

def delete_uploaded_document(

    document_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    document = delete_document_service(

        db=db,

        document_id=document_id,

        owner_id=current_user.id,

    )



    if not document:

        return {"message": "Document not found"}



    return {"message": "Document deleted successfully"}


