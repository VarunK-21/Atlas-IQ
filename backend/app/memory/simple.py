import logging

from sqlalchemy.orm import Session

from app.memory.base import ConversationMemoryProvider
from app.memory.types import ConversationContext, MemoryMessage
from app.models.message import Message

logger = logging.getLogger(__name__)

SUPPORTED_ROLES = {"user", "assistant"}


class RecentMessageMemoryProvider(ConversationMemoryProvider):
    """Keep the most recent chat turns with simple count and character limits."""

    def __init__(
        self,
        max_messages: int = 20,
        max_chars: int = 12000,
    ) -> None:
        self.max_messages = max_messages
        self.max_chars = max_chars

    def get_context(
        self,
        db: Session,
        chat_id: int,
    ) -> ConversationContext:
        rows = (
            db.query(Message)
            .filter(Message.chat_id == chat_id)
            .order_by(Message.created_at)
            .all()
        )

        messages = [
            MemoryMessage(role=row.role, content=row.content)
            for row in rows
            if row.role in SUPPORTED_ROLES
        ]

        trimmed = self._trim_messages(messages)

        logger.info(
            "Conversation memory loaded chat_id=%s total=%s selected=%s chars=%s",
            chat_id,
            len(messages),
            len(trimmed),
            sum(len(message.content) for message in trimmed),
        )

        return ConversationContext(messages=trimmed)

    def _trim_messages(self, messages: list[MemoryMessage]) -> list[MemoryMessage]:
        if not messages:
            return []

        trimmed = messages[-self.max_messages :]
        total_chars = sum(len(message.content) for message in trimmed)

        while trimmed and total_chars > self.max_chars:
            removed = trimmed.pop(0)
            total_chars -= len(removed.content)

        return trimmed
