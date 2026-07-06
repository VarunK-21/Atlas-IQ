from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime

from app.database.database import Base


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)

    chat_id = Column(
        Integer,
        ForeignKey("chats.id"),
    )

    role = Column(String, nullable=False)

    content = Column(Text, nullable=False)

    sources = Column(JSON, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
    )

    chat = relationship(
        "Chat",
        back_populates="messages",
    )
