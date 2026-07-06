from pydantic import BaseModel, Field


class RelatedChatDocument(BaseModel):
    id: int
    filename: str


class RelatedChatResponse(BaseModel):
    id: int
    title: str
    messages: int
    last_used: str | None = None
    times_retrieved: int
    documents: list[RelatedChatDocument]


class DocumentUpdate(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
