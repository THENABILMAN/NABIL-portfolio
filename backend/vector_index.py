"""Dense search over the canonical documents, read from a file that ships with the backend."""

import base64
import hashlib
import json
import math
import struct
from pathlib import Path
from typing import Any, Dict, List, Optional

import config


def fingerprint(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def normalize(vector: List[float]) -> List[float]:
    length = math.sqrt(sum(x * x for x in vector))
    return [x / length for x in vector] if length else vector


def read_index(path: Path = config.SEARCH_INDEX_PATH) -> Dict[str, Dict[str, str]]:
    """Entries by document id, or nothing if the file is missing or from another model."""
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    # Vectors from different models are not comparable.
    return data["entries"] if data.get("model") == config.EMBEDDING_MODEL else {}


def make_entry(text: str, vector: List[float]) -> Dict[str, str]:
    packed = struct.pack(f"<{config.EMBEDDING_DIMENSIONS}e", *normalize(vector))
    return {"text_hash": fingerprint(text), "vector": base64.b64encode(packed).decode("ascii")}


def write_index(entries: Dict[str, Dict[str, str]], path: Path = config.SEARCH_INDEX_PATH) -> None:
    body = {"model": config.EMBEDDING_MODEL, "entries": entries}
    path.write_text(json.dumps(body, indent=1) + "\n", encoding="utf-8", newline="\n")


class VectorIndex:
    def __init__(self, documents: List[Dict[str, Any]], entries: Optional[Dict[str, Dict[str, str]]] = None):
        entries = read_index() if entries is None else entries
        self.rows = []
        for doc in documents:
            entry = entries.get(doc["id"])
            # A fact edited since the last ingest has no valid vector. Lexical search still covers it.
            if entry and entry["text_hash"] == fingerprint(doc["text"]):
                vector = struct.unpack(f"<{config.EMBEDDING_DIMENSIONS}e", base64.b64decode(entry["vector"]))
                self.rows.append((doc, vector))

    def search(self, vector: List[float], top_k: int, entity_id: Optional[str] = None) -> List[Dict[str, Any]]:
        query = normalize(vector)
        found = [
            {"text": doc["text"], "metadata": doc["metadata"], "score": sum(a * b for a, b in zip(query, row))}
            for doc, row in self.rows
            if not entity_id or doc["metadata"].get("entity_id") == entity_id
        ]
        return sorted(found, key=lambda match: match["score"], reverse=True)[:top_k]
