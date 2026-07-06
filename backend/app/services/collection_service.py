from sqlalchemy.orm import Session

from app.models.collection import Collection
from app.schemas.collection import CollectionCreate


def create_collection(
    db: Session,
    collection: CollectionCreate,
    owner_id: int,
):
    new_collection = Collection(
        name=collection.name,
        description=collection.description,
        owner_id=owner_id,
    )

    db.add(new_collection)
    db.commit()
    db.refresh(new_collection)

    return new_collection


def get_all_collections(
    db: Session,
    owner_id: int,
    skip: int = 0,
    limit: int = 10,
    search: str | None = None,
):
    query = (
        db.query(Collection)
        .filter(Collection.owner_id == owner_id)
    )

    if search:
        query = query.filter(
            Collection.name.ilike(f"%{search}%")
        )

    return (
        query
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_owned_collection(
    db: Session,
    collection_id: int,
    owner_id: int,
) -> Collection | None:
    return (
        db.query(Collection)
        .filter(
            Collection.id == collection_id,
            Collection.owner_id == owner_id,
        )
        .first()
    )


def update_collection(
    db: Session,
    collection_id: int,
    owner_id: int,
    name: str,
    description: str | None = None,
) -> Collection | None:
    collection = get_owned_collection(
        db=db,
        collection_id=collection_id,
        owner_id=owner_id,
    )

    if collection is None:
        return None

    collection.name = name.strip()
    collection.description = description.strip() if description else None
    db.commit()
    db.refresh(collection)
    return collection