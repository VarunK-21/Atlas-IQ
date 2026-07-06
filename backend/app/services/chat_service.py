import json

from collections.abc import Iterator

from dataclasses import dataclass



from fastapi import HTTPException

from sqlalchemy.orm import Session



from app.memory import get_conversation_memory_provider

from app.memory.types import MemoryMessage

from app.models.chat import Chat
from app.models.chat_document import ChatDocument
from app.models.message import Message

from app.rag.llm import ask_llm, generate_chat_title, stream_llm

from app.rag.retriever import search

from app.services.chat_document_service import (
    attach_document_to_chat,
    record_documents_from_sources,
)



SNIPPET_MAX_LENGTH = 160


@dataclass(frozen=True)

class ChatTurnContext:

    question: str

    context: str

    sources: list[dict]

    history: list[MemoryMessage]





def create_chat(

    db: Session,

    title: str,

    collection_id: int,

    owner_id: int,

    document_id: int | None = None,

    title_user_set: bool = False,

):

    normalized_title = title.strip() or "New Chat"

    chat = Chat(

        title=normalized_title,

        collection_id=collection_id,

        owner_id=owner_id,

        title_user_set=title_user_set,

    )



    db.add(chat)

    db.commit()

    db.refresh(chat)



    if document_id is not None:

        attach_document_to_chat(

            db=db,

            chat_id=chat.id,

            document_id=document_id,

        )



    return chat





def get_user_chats(

    db: Session,

    owner_id: int,

):

    return (

        db.query(Chat)

        .filter(Chat.owner_id == owner_id)

        .order_by(Chat.created_at.desc())

        .all()

    )





def update_chat(

    db: Session,

    chat_id: int,

    owner_id: int,

    title: str,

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

        return None



    chat.title = title.strip()

    chat.title_user_set = True

    db.commit()

    db.refresh(chat)

    return chat





def delete_chat(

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

        return None

    db.query(Message).filter(Message.chat_id == chat_id).delete()

    db.query(ChatDocument).filter(ChatDocument.chat_id == chat_id).delete()

    db.delete(chat)

    db.commit()

    return chat





def create_message(

    db: Session,

    chat_id: int,

    role: str,

    content: str,

    sources: list[dict] | None = None,

):

    message = Message(

        chat_id=chat_id,

        role=role,

        content=content,

        sources=sources,

    )



    db.add(message)

    db.commit()

    db.refresh(message)



    return message





def get_chat_messages(

    db: Session,

    chat_id: int,

):

    return (

        db.query(Message)

        .filter(Message.chat_id == chat_id)

        .order_by(Message.created_at)

        .all()

    )





def build_snippet(content: str, max_length: int = SNIPPET_MAX_LENGTH) -> str:

    normalized = " ".join(content.split())



    if len(normalized) <= max_length:

        return normalized



    return f"{normalized[: max_length - 1].rstrip()}…"





def build_sources(chunks: list[dict]) -> list[dict]:

    return [

        {

            "document_id": int(chunk.get("document_id") or 0),

            "filename": chunk["filename"],

            "page": int(chunk.get("page") or 0),

            "location": chunk.get("location")
            or (f"Page {chunk.get('page')}" if chunk.get("page") else ""),

            "file_type": chunk.get("file_type", "pdf"),

            "snippet": build_snippet(chunk["content"]),

        }

        for chunk in chunks

    ]





def maybe_generate_chat_title(

    db: Session,

    chat_id: int,

    question: str,

    answer: str,

) -> str | None:

    chat = db.query(Chat).filter(Chat.id == chat_id).first()



    if chat is None or chat.title_user_set:

        return None



    user_message_count = (

        db.query(Message)

        .filter(

            Message.chat_id == chat_id,

            Message.role == "user",

        )

        .count()

    )



    if user_message_count != 1:

        return None



    try:

        generated_title = generate_chat_title(question, answer)

    except HTTPException:

        return None



    chat.title = generated_title

    db.commit()

    db.refresh(chat)

    return generated_title





def prepare_chat_turn(

    db: Session,

    chat_id: int,

    collection_id: int,

    question: str,

) -> ChatTurnContext:

    create_message(

        db=db,

        chat_id=chat_id,

        role="user",

        content=question,

    )



    results = search(

        query=question,

        collection_id=collection_id,

    )



    context = "\n\n".join(chunk["content"] for chunk in results)

    sources = build_sources(results)

    memory_provider = get_conversation_memory_provider()

    conversation = memory_provider.get_context(

        db=db,

        chat_id=chat_id,

    )



    return ChatTurnContext(

        question=question,

        context=context,

        sources=sources,

        history=conversation.messages,

    )





def finalize_assistant_turn(

    db: Session,

    chat_id: int,

    question: str,

    answer: str,

    sources: list[dict],

):

    assistant_message = create_message(

        db=db,

        chat_id=chat_id,

        role="assistant",

        content=answer,

        sources=sources,

    )



    record_documents_from_sources(

        db=db,

        chat_id=chat_id,

        sources=sources,

        used_at=assistant_message.created_at,

    )



    generated_title = maybe_generate_chat_title(

        db=db,

        chat_id=chat_id,

        question=question,

        answer=answer,

    )



    return assistant_message, generated_title





def generate_ai_response(

    db: Session,

    chat_id: int,

    collection_id: int,

    question: str,

):

    turn = prepare_chat_turn(

        db=db,

        chat_id=chat_id,

        collection_id=collection_id,

        question=question,

    )



    answer = ask_llm(

        turn.question,

        turn.context,

        history=turn.history,

    )



    _, generated_title = finalize_assistant_turn(

        db=db,

        chat_id=chat_id,

        question=question,

        answer=answer,

        sources=turn.sources,

    )



    response = {

        "answer": answer,

        "sources": turn.sources,

    }



    if generated_title:

        response["title"] = generated_title



    return response





def _format_sse(event: str, payload: dict) -> str:

    return f"event: {event}\ndata: {json.dumps(payload)}\n\n"





def generate_ai_response_stream(

    db: Session,

    chat_id: int,

    collection_id: int,

    question: str,

) -> Iterator[str]:

    turn = prepare_chat_turn(

        db=db,

        chat_id=chat_id,

        collection_id=collection_id,

        question=question,

    )



    answer_parts: list[str] = []



    try:

        for token in stream_llm(

            turn.question,

            turn.context,

            history=turn.history,

        ):

            answer_parts.append(token)

            yield _format_sse("token", {"content": token})

    except HTTPException as exc:

        yield _format_sse("error", {"detail": exc.detail})

        return



    answer = "".join(answer_parts)

    assistant_message, generated_title = finalize_assistant_turn(

        db=db,

        chat_id=chat_id,

        question=question,

        answer=answer,

        sources=turn.sources,

    )



    yield _format_sse("sources", {"sources": turn.sources})



    done_payload = {

        "message_id": assistant_message.id,

        "answer": answer,

    }



    if generated_title:

        done_payload["title"] = generated_title



    yield _format_sse("done", done_payload)


