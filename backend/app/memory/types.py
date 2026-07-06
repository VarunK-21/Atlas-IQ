from dataclasses import dataclass


@dataclass(frozen=True)
class MemoryMessage:
    role: str
    content: str


@dataclass(frozen=True)
class ConversationContext:
    messages: list[MemoryMessage]
