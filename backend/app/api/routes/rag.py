from fastapi import APIRouter, UploadFile, File

from app.rag.ingest import ingest_pdf
from app.rag.retriever import search
from app.rag.llm import ask_llm

from app.services.documents.document_service import save_uploaded_file

router = APIRouter(prefix="/rag", tags=["RAG"])


@router.post("/upload")
def upload_pdf(file: UploadFile = File(...)):

    file_path = save_uploaded_file(file)
    print(file_path)

    chunks = ingest_pdf(file_path)

    return {
        "message": "PDF uploaded successfully",
        "chunks_created": chunks
    }


@router.get("/search")
def search_documents(
    query: str,
    collection_id: int,
):
    results = search(
        query=query,
        collection_id=collection_id,
    )

    context = "\n\n".join(chunk["content"] for chunk in results)

    answer = ask_llm(query, context)

    return {
        "query": query,
        "collection_id": collection_id,
        "answer": answer,
        "sources": results,
    }