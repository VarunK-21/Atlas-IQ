from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer
from sqlalchemy.orm import relationship

from app.database.database import Base


class ChatDocument(Base):
    __tablename__ = "chat_documents"

    chat_id = Column(
        Integer,
        ForeignKey("chats.id"),
        primary_key=True,
    )
    document_id = Column(
        Integer,
        ForeignKey("documents.id"),
        primary_key=True,
    )
    first_used_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_used_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    times_retrieved = Column(Integer, default=0, nullable=False)

    chat = relationship(
        "Chat",
        back_populates="document_links",
    )
    document = relationship(
        "Document",
        back_populates="chat_links",
    )
