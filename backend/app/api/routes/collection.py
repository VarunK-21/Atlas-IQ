from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.oauth2 import get_current_user
from app.database.database import get_db
from app.models.user import User
from app.schemas.collection import CollectionCreate, CollectionResponse, CollectionUpdate
from app.services.collection_service import (
    create_collection,
    get_all_collections,
    update_collection,
)

router = APIRouter(
    prefix="/collections",
    tags=["Collections"],
)


@router.post("/")
def create_new_collection(
    collection: CollectionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_collection(
        db=db,
        collection=collection,
        owner_id=current_user.id,
    )


@router.get("/", response_model=list[CollectionResponse])
def get_collections(
    skip: int = 0,
    limit: int = 10,
    search: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_all_collections(
        db=db,
        owner_id=current_user.id,
        skip=skip,
        limit=limit,
        search=search,
    )


@router.patch("/{collection_id}", response_model=CollectionResponse)
def rename_collection(
    collection_id: int,
    payload: CollectionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    collection = update_collection(
        db=db,
        collection_id=collection_id,
        owner_id=current_user.id,
        name=payload.name,
        description=payload.description,
    )

    if collection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Collection not found",
        )

    return collection
