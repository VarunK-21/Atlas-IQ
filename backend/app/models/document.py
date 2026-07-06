from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship

from app.database.database import Base


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)

    filename = Column(String, nullable=False)

    filepath = Column(String, nullable=False)

    owner_id = Column(Integer, ForeignKey("users.id"))
    collection_id = Column(Integer, ForeignKey("collections.id"))

    file_type = Column(String, nullable=False, default="pdf")

    owner = relationship("User", back_populates="documents")

    collection = relationship(
        "Collection",
        back_populates="documents",
    )

    chat_links = relationship(
        "ChatDocument",
        back_populates="document",
    )