from pathlib import Path

EXTENSION_TO_TYPE: dict[str, str] = {
    ".pdf": "pdf",
    ".txt": "txt",
    ".md": "md",
    ".markdown": "md",
    ".csv": "csv",
    ".json": "json",
    ".docx": "docx",
    ".xlsx": "xlsx",
    ".rtf": "rtf",
    ".html": "html",
    ".htm": "html",
    ".log": "txt",
}

MIME_TO_TYPE: dict[str, str] = {
    "application/pdf": "pdf",
    "text/plain": "txt",
    "text/markdown": "md",
    "text/csv": "csv",
    "application/json": "json",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/rtf": "rtf",
    "text/rtf": "rtf",
    "text/html": "html",
}

FILE_TYPE_LABELS: dict[str, str] = {
    "pdf": "PDF",
    "txt": "Text",
    "md": "Markdown",
    "csv": "CSV",
    "json": "JSON",
    "docx": "Word",
    "xlsx": "Excel",
    "rtf": "RTF",
    "html": "HTML",
}

FILE_TYPE_MIME: dict[str, str] = {
    "pdf": "application/pdf",
    "txt": "text/plain; charset=utf-8",
    "md": "text/markdown; charset=utf-8",
    "csv": "text/csv; charset=utf-8",
    "json": "application/json; charset=utf-8",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "rtf": "application/rtf",
    "html": "text/html; charset=utf-8",
}

SUPPORTED_EXTENSIONS = sorted(EXTENSION_TO_TYPE.keys())


def detect_file_type(filename: str, content_type: str | None = None) -> str | None:
    extension = Path(filename).suffix.lower()
    if extension in EXTENSION_TO_TYPE:
        return EXTENSION_TO_TYPE[extension]

    if content_type:
        normalized = content_type.split(";")[0].strip().lower()
        if normalized in MIME_TO_TYPE:
            return MIME_TO_TYPE[normalized]

    return None


def is_supported_file(filename: str, content_type: str | None = None) -> bool:
    return detect_file_type(filename, content_type) is not None


def get_mime_type(file_type: str) -> str:
    return FILE_TYPE_MIME.get(file_type, "application/octet-stream")
