from datetime import datetime

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.chat import Chat
from app.models.chat_document import ChatDocument
from app.models.document import Document
from app.models.message import Message


def attach_document_to_chat(
    db: Session,
    chat_id: int,
    document_id: int,
) -> ChatDocument:
    existing = (
        db.query(ChatDocument)
        .filter(
            ChatDocument.chat_id == chat_id,
            ChatDocument.document_id == document_id,
        )
        .first()
    )

    if existing:
        return existing

    now = datetime.utcnow()
    link = ChatDocument(
        chat_id=chat_id,
        document_id=document_id,
        first_used_at=now,
        last_used_at=now,
        times_retrieved=0,
    )
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


def _upsert_document_link(
    db: Session,
    chat_id: int,
    document_id: int,
    *,
    increment: int = 1,
    used_at: datetime | None = None,
) -> None:
    if not document_id:
        return

    used_at = used_at or datetime.utcnow()
    link = (
        db.query(ChatDocument)
        .filter(
            ChatDocument.chat_id == chat_id,
            ChatDocument.document_id == document_id,
        )
        .first()
    )

    if link:
        link.times_retrieved += increment
        if link.last_used_at is None or used_at >= link.last_used_at:
            link.last_used_at = used_at
        return

    db.add(
        ChatDocument(
            chat_id=chat_id,
            document_id=document_id,
            first_used_at=used_at,
            last_used_at=used_at,
            times_retrieved=max(increment, 1),
        )
    )


def record_retrieved_documents(
    db: Session,
    chat_id: int,
    chunks: list[dict],
) -> None:
    document_ids = {
        int(chunk["document_id"])
        for chunk in chunks
        if chunk.get("document_id")
    }

    if not document_ids:
        return

    now = datetime.utcnow()

    for document_id in document_ids:
        _upsert_document_link(
            db=db,
            chat_id=chat_id,
            document_id=document_id,
            increment=1,
            used_at=now,
        )

    db.commit()


def record_documents_from_sources(
    db: Session,
    chat_id: int,
    sources: list[dict],
    *,
    used_at: datetime | None = None,
) -> None:
    document_ids = {
        int(source["document_id"])
        for source in sources
        if source.get("document_id")
    }

    if not document_ids:
        return

    used_at = used_at or datetime.utcnow()

    for document_id in document_ids:
        _upsert_document_link(
            db=db,
            chat_id=chat_id,
            document_id=document_id,
            increment=1,
            used_at=used_at,
        )

    db.commit()


def sync_document_links_from_message_history(
    db: Session,
    document_id: int,
    owner_id: int,
) -> None:
    messages = (
        db.query(Message)
        .join(Chat, Chat.id == Message.chat_id)
        .filter(
            Chat.owner_id == owner_id,
            Message.role == "assistant",
            Message.sources.isnot(None),
        )
        .order_by(Message.created_at)
        .all()
    )

    usage_by_chat: dict[int, dict] = {}

    for message in messages:
        for source in message.sources or []:
            source_document_id = int(source.get("document_id") or 0)
            if source_document_id != document_id:
                continue

            entry = usage_by_chat.setdefault(
                message.chat_id,
                {"count": 0, "last_used_at": message.created_at},
            )
            entry["count"] += 1
            entry["last_used_at"] = message.created_at

    for chat_id, usage in usage_by_chat.items():
        link = (
            db.query(ChatDocument)
            .filter(
                ChatDocument.chat_id == chat_id,
                ChatDocument.document_id == document_id,
            )
            .first()
        )

        if link:
            link.times_retrieved = max(link.times_retrieved, usage["count"])
            link.last_used_at = usage["last_used_at"]
            if link.first_used_at is None:
                link.first_used_at = usage["last_used_at"]
        else:
            db.add(
                ChatDocument(
                    chat_id=chat_id,
                    document_id=document_id,
                    first_used_at=usage["last_used_at"],
                    last_used_at=usage["last_used_at"],
                    times_retrieved=usage["count"],
                )
            )

    db.commit()


def get_related_chat_counts(
    db: Session,
    document_ids: list[int],
    owner_id: int,
) -> dict[int, int]:
    if not document_ids:
        return {}

    for document_id in document_ids:
        sync_document_links_from_message_history(
            db=db,
            document_id=document_id,
            owner_id=owner_id,
        )

    rows = (
        db.query(
            ChatDocument.document_id,
            func.count(ChatDocument.chat_id),
        )
        .join(Chat, Chat.id == ChatDocument.chat_id)
        .filter(
            ChatDocument.document_id.in_(document_ids),
            ChatDocument.times_retrieved > 0,
            Chat.owner_id == owner_id,
        )
        .group_by(ChatDocument.document_id)
        .all()
    )

    return {document_id: count for document_id, count in rows}


def _documents_for_chat(
    db: Session,
    chat_id: int,
) -> list[dict]:
    rows = (
        db.query(Document.id, Document.filename)
        .join(ChatDocument, ChatDocument.document_id == Document.id)
        .filter(
            ChatDocument.chat_id == chat_id,
            ChatDocument.times_retrieved > 0,
        )
        .order_by(Document.filename)
        .all()
    )

    return [{"id": row.id, "filename": row.filename} for row in rows]


def get_related_chats(
    db: Session,
    document_id: int,
    owner_id: int,
) -> list[dict]:
    sync_document_links_from_message_history(
        db=db,
        document_id=document_id,
        owner_id=owner_id,
    )

    links = (
        db.query(ChatDocument)
        .join(Chat, Chat.id == ChatDocument.chat_id)
        .filter(
            ChatDocument.document_id == document_id,
            ChatDocument.times_retrieved > 0,
            Chat.owner_id == owner_id,
        )
        .order_by(ChatDocument.last_used_at.desc())
        .all()
    )

    results = []

    for link in links:
        chat = link.chat
        message_count = (
            db.query(Message)
            .filter(Message.chat_id == chat.id)
            .count()
        )

        results.append(
            {
                "id": chat.id,
                "title": chat.title,
                "messages": message_count,
                "last_used": link.last_used_at.isoformat()
                if link.last_used_at
                else None,
                "times_retrieved": link.times_retrieved,
                "documents": _documents_for_chat(db, chat.id),
            }
        )

    return results
