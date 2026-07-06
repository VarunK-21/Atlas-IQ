from sqlalchemy import Boolean, Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from app.database.database import Base


class Chat(Base):
    __tablename__ = "chats"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String, nullable=False)

    title_user_set = Column(Boolean, default=False, nullable=False)

    owner_id = Column(Integer, ForeignKey("users.id"))

    collection_id = Column(Integer, ForeignKey("collections.id"))

    created_at = Column(DateTime, default=datetime.utcnow)

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
    )

    owner = relationship(
        "User",
        back_populates="chats",
    )

    collection = relationship(
        "Collection",
        back_populates="chats",
    )

    messages = relationship(
        "Message",
        back_populates="chat",
        cascade="all, delete",
    )

    document_links = relationship(
        "ChatDocument",
        back_populates="chat",
        cascade="all, delete",
    )