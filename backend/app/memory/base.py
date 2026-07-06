from abc import ABC, abstractmethod

from sqlalchemy.orm import Session

from app.memory.types import ConversationContext


class ConversationMemoryProvider(ABC):
    """Extension point for conversation memory strategies.

    Future LangChain or LangGraph memory implementations can replace the
    default provider without changing chat routes or the LLM client.
    """

    @abstractmethod
    def get_context(
        self,
        db: Session,
        chat_id: int,
    ) -> ConversationContext:
        """Return chronologically ordered messages selected for the next LLM call."""
