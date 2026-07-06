from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship

from app.database.database import Base


class Collection(Base):
    __tablename__ = "collections"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(255), nullable=False)

    description = Column(String(500), nullable=True)

    owner_id = Column(Integer, ForeignKey("users.id"))

    owner = relationship("User", back_populates="collections")

    documents = relationship(
        "Document",
        back_populates="collection",
        cascade="all, delete",
    )

    chats = relationship(
    "Chat",
    back_populates="collection",
    cascade="all, delete",
    )