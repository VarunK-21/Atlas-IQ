from app.models.chat import Chat
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.auth.oauth2 import get_current_user
from app.database.database import SessionLocal, get_db
from app.models.collection import Collection
from app.models.user import User
from app.services.documents.document_metadata import get_owned_document
from app.schemas.chat import ChatCreate, ChatResponse, ChatUpdate
from app.schemas.message import (
    MessageCreate,
    MessageResponse,
    MessageSendResponse,
)
from app.services.chat_service import (
    create_chat,
    delete_chat,
    get_user_chats,
    get_chat_messages,
    generate_ai_response,
    generate_ai_response_stream,
    update_chat,
)

router = APIRouter(
    prefix="/chats",
    tags=["Chats"],
)


def get_owned_chat(
    db: Session,
    chat_id: int,
    owner_id: int,
):
    chat = (
        db.query(Chat)
        .filter(
            Chat.id == chat_id,
            Chat.owner_id == owner_id,
        )
        .first()
    )

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found",
        )

    return chat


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


@router.post("/", response_model=ChatResponse)
def create_new_chat(
    chat: ChatCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ensure_collection_owner(
        db=db,
        collection_id=chat.collection_id,
        owner_id=current_user.id,
    )

    if chat.document_id is not None:
        document = get_owned_document(
            db=db,
            document_id=chat.document_id,
            owner_id=current_user.id,
        )

        if document is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found",
            )

        if document.collection_id != chat.collection_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Document does not belong to the selected knowledge base",
            )

    return create_chat(
        db=db,
        title=chat.title,
        collection_id=chat.collection_id,
        owner_id=current_user.id,
        document_id=chat.document_id,
        title_user_set=chat.title_user_set,
    )


@router.get("/", response_model=List[ChatResponse])
def get_chats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_user_chats(
        db=db,
        owner_id=current_user.id,
    )


@router.patch("/{chat_id}", response_model=ChatResponse)
def rename_chat(
    chat_id: int,
    payload: ChatUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chat = update_chat(
        db=db,
        chat_id=chat_id,
        owner_id=current_user.id,
        title=payload.title,
    )

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found",
        )

    return chat


@router.delete("/{chat_id}")
def delete_chat_by_id(
    chat_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chat = delete_chat(
        db=db,
        chat_id=chat_id,
        owner_id=current_user.id,
    )

    if chat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat not found",
        )

    return {"message": "Chat deleted successfully"}


@router.get(
    "/{chat_id}/messages",
    response_model=List[MessageResponse],
)
def get_messages(
    chat_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_chat(
        db=db,
        chat_id=chat_id,
        owner_id=current_user.id,
    )

    return get_chat_messages(
        db=db,
        chat_id=chat_id,
    )


@router.post(
    "/{chat_id}/messages",
    response_model=MessageSendResponse,
)
def send_message(
    chat_id: int,
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chat = get_owned_chat(
        db=db,
        chat_id=chat_id,
        owner_id=current_user.id,
    )

    return generate_ai_response(
        db=db,
        chat_id=chat.id,
        collection_id=chat.collection_id,
        question=message.content,
    )


@router.post("/{chat_id}/messages/stream")
def send_message_stream(
    chat_id: int,
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    chat = get_owned_chat(
        db=db,
        chat_id=chat_id,
        owner_id=current_user.id,
    )

    def event_generator():
        import json

        stream_db = SessionLocal()
        try:
            yield from generate_ai_response_stream(
                db=stream_db,
                chat_id=chat.id,
                collection_id=chat.collection_id,
                question=message.content,
            )
        except HTTPException as exc:
            yield (
                "event: error\n"
                f"data: {json.dumps({'detail': exc.detail})}\n\n"
            )
        finally:
            stream_db.close()

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )