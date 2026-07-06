from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password = Column(String(255), nullable=False)

    collections = relationship(
        "Collection",
        back_populates="owner",
        cascade="all, delete",
    )

    documents = relationship(
        "Document",
        back_populates="owner",
        cascade="all, delete",
    )

    chats = relationship(
    "Chat",
    back_populates="owner",
    cascade="all, delete",
)