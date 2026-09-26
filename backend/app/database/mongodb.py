import os
import logging
import asyncio
from typing import Dict, Any, List, Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from bson import ObjectId

logger = logging.getLogger("mongodb")

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "sit_structured_c")

client: Optional[AsyncIOMotorClient] = None
db: Optional[AsyncIOMotorDatabase] = None
_is_connected = False

# Resilient in-memory storage fallback if MongoDB is unreachable
class MemoryCollection:
    def __init__(self, name: str):
        self.name = name
        self.data: List[Dict[str, Any]] = []

    def _matches(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for k, v in query.items():
            if k == "$or" and isinstance(v, list):
                if not any(self._matches(doc, q) for q in v):
                    return False
                continue
            if k not in doc:
                return False
            val = doc[k]
            if isinstance(v, dict):
                if "$in" in v and val not in v["$in"]:
                    return False
                if "$gte" in v and not (val >= v["$gte"]):
                    return False
                if "$lte" in v and not (val <= v["$lte"]):
                    return False
            elif str(val) != str(v):
                return False
        return True

    async def insert_one(self, doc: Dict[str, Any]):
        doc_copy = dict(doc)
        if "_id" not in doc_copy:
            doc_copy["_id"] = str(ObjectId())
        elif isinstance(doc_copy["_id"], ObjectId):
            doc_copy["_id"] = str(doc_copy["_id"])
        self.data.append(doc_copy)
        class InsertResult:
            def __init__(self, inserted_id):
                self.inserted_id = inserted_id
        return InsertResult(doc_copy["_id"])

    async def insert_many(self, docs: List[Dict[str, Any]]):
        ids = []
        for d in docs:
            res = await self.insert_one(d)
            ids.append(res.inserted_id)
        class InsertManyResult:
            def __init__(self, inserted_ids):
                self.inserted_ids = inserted_ids
        return InsertManyResult(ids)

    async def find_one(self, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        for d in self.data:
            if self._matches(d, query):
                return dict(d)
        return None

    def find(self, query: Optional[Dict[str, Any]] = None, sort: Optional[List] = None):
        q = query or {}
        matched = [dict(d) for d in self.data if self._matches(d, q)]
        if sort:
            # simple sort by first key
            key, direction = sort[0]
            matched.sort(key=lambda x: x.get(key, 0), reverse=(direction == -1))
        class AsyncCursor:
            def __init__(self, items):
                self.items = items
            def __aiter__(self):
                self._iter = iter(self.items)
                return self
            async def __anext__(self):
                try:
                    return next(self._iter)
                except StopIteration:
                    raise StopAsyncIteration
            async def to_list(self, length: Optional[int] = None):
                if length is not None:
                    return self.items[:length]
                return self.items
            def sort(self, key, direction=1):
                self.items.sort(key=lambda x: x.get(key, 0), reverse=(direction == -1))
                return self
            def limit(self, count):
                self.items = self.items[:count]
                return self
        return AsyncCursor(matched)

    async def update_one(self, query: Dict[str, Any], update: Dict[str, Any]):
        for doc in self.data:
            if self._matches(doc, query):
                if "$set" in update:
                    for k, v in update["$set"].items():
                        doc[k] = v
                else:
                    for k, v in update.items():
                        if not k.startswith("$"):
                            doc[k] = v
                class UpdateResult:
                    matched_count = 1
                    modified_count = 1
                return UpdateResult()
        class UpdateResult:
            matched_count = 0
            modified_count = 0
        return UpdateResult()

    async def delete_one(self, query: Dict[str, Any]):
        for i, doc in enumerate(self.data):
            if self._matches(doc, query):
                del self.data[i]
                class DeleteResult:
                    deleted_count = 1
                return DeleteResult()
        class DeleteResult:
            deleted_count = 0
        return DeleteResult()

    async def count_documents(self, query: Dict[str, Any]) -> int:
        return sum(1 for d in self.data if self._matches(d, query))


class MemoryDB:
    def __init__(self):
        self._collections: Dict[str, MemoryCollection] = {}

    def __getitem__(self, name: str) -> MemoryCollection:
        if name not in self._collections:
            self._collections[name] = MemoryCollection(name)
        return self._collections[name]


memory_db_instance = MemoryDB()

async def init_db():
    global client, db, _is_connected
    try:
        logger.info(f"Connecting to MongoDB at {MONGO_URI}...")
        client = AsyncIOMotorClient(MONGO_URI, serverSelectionTimeoutMS=2500)
        # Verify connection
        await client.admin.command('ping')
        db = client[DB_NAME]
        _is_connected = True
        logger.info(f"Successfully connected to MongoDB database '{DB_NAME}'")
    except Exception as e:
        logger.warning(f"MongoDB connection failed ({e}). Falling back to resilient in-memory storage.")
        _is_connected = False
        db = None

async def close_db():
    global client
    if client:
        client.close()
        logger.info("MongoDB connection closed.")

def get_collection(name: str):
    if _is_connected and db is not None:
        return db[name]
    return memory_db_instance[name]
