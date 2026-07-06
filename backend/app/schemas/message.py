from pydantic import BaseModel
from datetime import datetime


class MessageCreate(BaseModel):
    content: str


class SourceCitation(BaseModel):
    document_id: int = 0
    filename: str
    page: int
    snippet: str
    location: str | None = None
    file_type: str | None = None


class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime
    sources: list[SourceCitation] | None = None

    class Config:
        from_attributes = True


class MessageSendResponse(BaseModel):
    answer: str
    sources: list[SourceCitation]
    title: str | None = None
