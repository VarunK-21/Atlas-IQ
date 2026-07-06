export const SUPPORTED_FILE_EXTENSIONS = [
  ".pdf",
  ".txt",
  ".md",
  ".markdown",
  ".csv",
  ".json",
  ".docx",
  ".xlsx",
  ".rtf",
  ".html",
  ".htm",
  ".log",
] as const;

export const ACCEPTED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/rtf",
  "text/rtf",
  "text/html",
].join(",");

export const FILE_TYPE_LABELS: Record<string, string> = {
  pdf: "PDF",
  txt: "Text",
  md: "Markdown",
  csv: "CSV",
  json: "JSON",
  docx: "Word",
  xlsx: "Excel",
  rtf: "RTF",
  html: "HTML",
};

export function detectClientFileType(file: File): string | null {
  const extension = file.name.includes(".")
    ? file.name.slice(file.name.lastIndexOf(".")).toLowerCase()
    : "";

  const extensionMap: Record<string, string> = {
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
  };

  if (extension in extensionMap) {
    return extensionMap[extension];
  }

  const mimeMap: Record<string, string> = {
    "application/pdf": "pdf",
    "text/plain": "txt",
    "text/markdown": "md",
    "text/csv": "csv",
    "application/json": "json",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      "docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/rtf": "rtf",
    "text/rtf": "rtf",
    "text/html": "html",
  };

  return mimeMap[file.type] ?? null;
}

export function isSupportedUpload(file: File): boolean {
  return detectClientFileType(file) !== null;
}

export function formatFileTypeLabel(fileType?: string | null) {
  if (!fileType) {
    return "Document";
  }

  return FILE_TYPE_LABELS[fileType] ?? fileType.toUpperCase();
}

export function formatSegmentLabel(
  fileType: string | undefined,
  page: number,
  location?: string | null,
) {
  if (location) {
    return location;
  }

  if (fileType === "pdf") {
    return page > 0 ? `Page ${page}` : "Document";
  }

  if (fileType === "xlsx") {
    return page > 0 ? `Sheet ${page}` : "Spreadsheet";
  }

  if (fileType === "docx") {
    return page > 0 ? `Section ${page}` : "Document";
  }

  return page > 0 ? `Part ${page}` : "Document";
}

export function formatSegmentCount(document: {
  file_type?: string;
  segment_count?: number;
  page_count?: number;
}) {
  const count = document.segment_count ?? document.page_count ?? 0;
  const fileType = document.file_type ?? "pdf";

  if (fileType === "pdf") {
    return `${count} page${count === 1 ? "" : "s"}`;
  }

  if (fileType === "xlsx") {
    return `${count} sheet${count === 1 ? "" : "s"}`;
  }

  if (fileType === "docx") {
    return `${count} section${count === 1 ? "" : "s"}`;
  }

  return `${count} segment${count === 1 ? "" : "s"}`;
}
