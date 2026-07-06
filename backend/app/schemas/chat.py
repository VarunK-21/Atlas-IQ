from pydantic import BaseModel
from datetime import datetime


class ChatCreate(BaseModel):
    title: str
    collection_id: int
    document_id: int | None = None
    title_user_set: bool = False


class ChatUpdate(BaseModel):
    title: str


class ChatResponse(BaseModel):
    id: int
    title: str
    collection_id: int
    created_at: datetime

    class Config:
        from_attributes = True