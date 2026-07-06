import csv
import json
from io import StringIO
from pathlib import Path

from bs4 import BeautifulSoup
from docx import Document as DocxDocument
from openpyxl import load_workbook
from pypdf import PdfReader

from app.rag.extractors.base import TextSegment

SEGMENT_CHAR_LIMIT = 3500


def _split_long_text(text: str, *, prefix: str) -> list[TextSegment]:
    normalized = text.strip()
    if not normalized:
        return []

    segments: list[TextSegment] = []
    start = 0
    page = 1

    while start < len(normalized):
        end = min(start + SEGMENT_CHAR_LIMIT, len(normalized))
        chunk = normalized[start:end].strip()
        if chunk:
            label = prefix if page == 1 and len(normalized) <= SEGMENT_CHAR_LIMIT else f"{prefix} {page}"
            segments.append(
                TextSegment(
                    text=chunk,
                    page=page,
                    location=label,
                )
            )
            page += 1
        start = end

    return segments


def extract_pdf_segments(file_path: str) -> list[TextSegment]:
    reader = PdfReader(file_path)
    segments: list[TextSegment] = []

    for page_number, page in enumerate(reader.pages, start=1):
        extracted = (page.extract_text() or "").strip()
        if not extracted:
            continue

        segments.append(
            TextSegment(
                text=extracted,
                page=page_number,
                location=f"Page {page_number}",
            )
        )

    return segments


def extract_plain_text_segments(file_path: str, *, label: str) -> list[TextSegment]:
    text = Path(file_path).read_text(encoding="utf-8", errors="ignore")
    return _split_long_text(text, prefix=label)


def extract_csv_segments(file_path: str) -> list[TextSegment]:
    raw = Path(file_path).read_text(encoding="utf-8", errors="ignore")
    reader = csv.reader(StringIO(raw))
    rows = [" | ".join(cell.strip() for cell in row if cell.strip()) for row in reader]
    rows = [row for row in rows if row]

    if not rows:
        return []

    grouped: list[str] = []
    batch: list[str] = []

    for row in rows:
        batch.append(row)
        if len("\n".join(batch)) >= SEGMENT_CHAR_LIMIT:
            grouped.append("\n".join(batch))
            batch = []

    if batch:
        grouped.append("\n".join(batch))

    return [
        TextSegment(
            text=chunk,
            page=index,
            location=f"Rows {index}",
        )
        for index, chunk in enumerate(grouped, start=1)
    ]


def extract_json_segments(file_path: str) -> list[TextSegment]:
    payload = json.loads(Path(file_path).read_text(encoding="utf-8", errors="ignore"))
    text = json.dumps(payload, indent=2, ensure_ascii=False)
    return _split_long_text(text, prefix="JSON")


def extract_docx_segments(file_path: str) -> list[TextSegment]:
    document = DocxDocument(file_path)
    paragraphs = [paragraph.text.strip() for paragraph in document.paragraphs if paragraph.text.strip()]

    if not paragraphs:
        return []

    grouped: list[str] = []
    current: list[str] = []
    current_len = 0

    for paragraph in paragraphs:
        if current and current_len + len(paragraph) > SEGMENT_CHAR_LIMIT:
            grouped.append("\n\n".join(current))
            current = [paragraph]
            current_len = len(paragraph)
            continue

        current.append(paragraph)
        current_len += len(paragraph)

    if current:
        grouped.append("\n\n".join(current))

    return [
        TextSegment(
            text=chunk,
            page=index,
            location=f"Section {index}",
        )
        for index, chunk in enumerate(grouped, start=1)
    ]


def extract_xlsx_segments(file_path: str) -> list[TextSegment]:
    workbook = load_workbook(file_path, read_only=True, data_only=True)
    segments: list[TextSegment] = []

    for index, sheet_name in enumerate(workbook.sheetnames, start=1):
        sheet = workbook[sheet_name]
        rows: list[str] = []

        for row in sheet.iter_rows(values_only=True):
            cells = [str(cell).strip() for cell in row if cell is not None and str(cell).strip()]
            if cells:
                rows.append(" | ".join(cells))

        text = "\n".join(rows).strip()
        if not text:
            continue

        segments.append(
            TextSegment(
                text=text,
                page=index,
                location=f"Sheet: {sheet_name}",
            )
        )

    workbook.close()
    return segments


def extract_html_segments(file_path: str) -> list[TextSegment]:
    html = Path(file_path).read_text(encoding="utf-8", errors="ignore")
    soup = BeautifulSoup(html, "html.parser")
    text = soup.get_text("\n", strip=True)
    return _split_long_text(text, prefix="HTML")


def extract_rtf_segments(file_path: str) -> list[TextSegment]:
    raw = Path(file_path).read_text(encoding="utf-8", errors="ignore")
    text = raw.replace("\\par", "\n")
    cleaned = "".join(char for char in text if char.isprintable() or char in {"\n", "\t"})
    return _split_long_text(cleaned, prefix="RTF")


def extract_segments(file_path: str, file_type: str) -> list[TextSegment]:
    extractors = {
        "pdf": extract_pdf_segments,
        "txt": lambda path: extract_plain_text_segments(path, label="Text"),
        "md": lambda path: extract_plain_text_segments(path, label="Markdown"),
        "csv": extract_csv_segments,
        "json": extract_json_segments,
        "docx": extract_docx_segments,
        "xlsx": extract_xlsx_segments,
        "html": extract_html_segments,
        "rtf": extract_rtf_segments,
    }

    extractor = extractors.get(file_type)
    if extractor is None:
        raise ValueError(f"Unsupported file type: {file_type}")

    return extractor(file_path)
