from dataclasses import dataclass


@dataclass(frozen=True)
class TextSegment:
    text: str
    page: int
    location: str
