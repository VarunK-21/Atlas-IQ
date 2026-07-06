import logging
import os
from collections.abc import Iterator

from fastapi import HTTPException, status
from ollama import Client, ResponseError

from app.memory.types import MemoryMessage

logger = logging.getLogger(__name__)

if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setLevel(logging.INFO)
    logger.addHandler(_handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False

DEFAULT_OLLAMA_HOST = "http://127.0.0.1:11434"
DEFAULT_OLLAMA_MODEL = "qwen3:4b"


def _resolve_ollama_host() -> str:
    host = os.getenv("OLLAMA_HOST", DEFAULT_OLLAMA_HOST).strip()
    return host or DEFAULT_OLLAMA_HOST


def _resolve_ollama_model() -> str:
    model = os.getenv("OLLAMA_MODEL", DEFAULT_OLLAMA_MODEL).strip()
    return model or DEFAULT_OLLAMA_MODEL


def _build_system_prompt(context: str) -> str:
    return f"""You are an enterprise AI knowledge assistant for AtlasIQ.

Use the retrieved document context below as the primary source of truth for factual answers.
Use the conversation history for continuity when the user refers to earlier turns.

Retrieved Document Context:
{context}

If the document context does not contain the answer, say you could not find it in the uploaded documents."""


def _build_chat_messages(
    question: str,
    context: str,
    history: list[MemoryMessage] | None = None,
) -> list[dict[str, str]]:
    history = history or []
    prior_turns = list(history)

    if (
        prior_turns
        and prior_turns[-1].role == "user"
        and prior_turns[-1].content == question
    ):
        prior_turns = prior_turns[:-1]

    messages = [
        {
            "role": "system",
            "content": _build_system_prompt(context),
        }
    ]

    for message in prior_turns:
        if message.role in {"user", "assistant"}:
            messages.append(
                {
                    "role": message.role,
                    "content": message.content,
                }
            )

    messages.append(
        {
            "role": "user",
            "content": question,
        }
    )

    return messages


def _handle_ollama_errors(exc: Exception) -> HTTPException:
    if isinstance(exc, HTTPException):
        return exc

    if isinstance(exc, ConnectionError):
        logger.exception("Ollama connection failed")
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Unable to reach the Ollama server. "
                f"Checked host '{_resolve_ollama_host()}'. "
                "Ensure Ollama is running and listening on port 11434."
            ),
        )

    if isinstance(exc, ResponseError):
        logger.exception("Ollama model request failed")
        return HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ollama request failed for model '{_resolve_ollama_model()}': {exc}",
        )

    logger.exception("Unexpected Ollama streaming failure")
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Unexpected error while generating the assistant response.",
    )


def ask_llm(
    question: str,
    context: str,
    history: list[MemoryMessage] | None = None,
) -> str:
    host = _resolve_ollama_host()
    model = _resolve_ollama_model()
    chat_messages = _build_chat_messages(
        question=question,
        context=context,
        history=history,
    )

    logger.info(
        "Ollama request starting host=%s model=%s history_turns=%s stream=%s",
        host,
        model,
        max(len(chat_messages) - 2, 0),
        False,
    )

    try:
        with Client(host=host) as client:
            models = client.list()
            available_models = [item.model for item in models.models]
            logger.info(
                "Ollama connection succeeded host=%s available_models=%s",
                host,
                available_models,
            )

            if model not in available_models:
                logger.warning(
                    "Configured Ollama model '%s' was not found in available models: %s",
                    model,
                    available_models,
                )

            response = client.chat(
                model=model,
                messages=chat_messages,
                stream=False,
            )
    except (ConnectionError, ResponseError) as exc:
        raise _handle_ollama_errors(exc) from exc

    return response.message.content


def stream_llm(
    question: str,
    context: str,
    history: list[MemoryMessage] | None = None,
) -> Iterator[str]:
    host = _resolve_ollama_host()
    model = _resolve_ollama_model()
    chat_messages = _build_chat_messages(
        question=question,
        context=context,
        history=history,
    )

    logger.info(
        "Ollama request starting host=%s model=%s history_turns=%s stream=%s",
        host,
        model,
        max(len(chat_messages) - 2, 0),
        True,
    )

    try:
        with Client(host=host) as client:
            models = client.list()
            available_models = [item.model for item in models.models]
            logger.info(
                "Ollama connection succeeded host=%s available_models=%s",
                host,
                available_models,
            )

            if model not in available_models:
                logger.warning(
                    "Configured Ollama model '%s' was not found in available models: %s",
                    model,
                    available_models,
                )

            stream = client.chat(
                model=model,
                messages=chat_messages,
                stream=True,
            )

            for chunk in stream:
                token = chunk.message.content
                if token:
                    yield token
    except (ConnectionError, ResponseError) as exc:
        raise _handle_ollama_errors(exc) from exc


def generate_chat_title(user_message: str, assistant_message: str) -> str:
    host = _resolve_ollama_host()
    model = _resolve_ollama_model()
    prompt = f"""Generate a concise conversation title using 3 to 6 words.
Return only the title text. No quotes, punctuation at the end, or explanation.

User message:
{user_message}

Assistant reply:
{assistant_message[:500]}

Title:"""

    try:
        with Client(host=host) as client:
            response = client.chat(
                model=model,
                messages=[{"role": "user", "content": prompt}],
                stream=False,
            )
    except (ConnectionError, ResponseError) as exc:
        raise _handle_ollama_errors(exc) from exc

    title = response.message.content.strip().strip('"').strip("'")
    words = title.split()

    if len(words) > 8:
        title = " ".join(words[:6])

    return title or "New Chat"
