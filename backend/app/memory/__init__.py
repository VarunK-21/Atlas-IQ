from app.core.config import settings
from app.memory.base import ConversationMemoryProvider
from app.memory.simple import RecentMessageMemoryProvider


def get_conversation_memory_provider() -> ConversationMemoryProvider:
    return RecentMessageMemoryProvider(
        max_messages=settings.CHAT_MEMORY_MAX_MESSAGES,
        max_chars=settings.CHAT_MEMORY_MAX_CHARS,
    )


__all__ = [
    "ConversationMemoryProvider",
    "get_conversation_memory_provider",
]
