"""Embed the canonical documents into search_index.json. Only new or edited ones are sent."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import config
from embeddings import Embeddings
from knowledge_store import KnowledgeStore
from vector_index import fingerprint, make_entry, read_index, write_index


def run_ingestion() -> None:
    if not (config.OPENROUTER_API_KEY or config.EMBEDDING_URL):
        raise RuntimeError("Set OPENROUTER_API_KEY or EMBEDDING_URL")

    docs = KnowledgeStore().documents
    old = read_index()
    changed = [d for d in docs if old.get(d["id"], {}).get("text_hash") != fingerprint(d["text"])]
    vectors = Embeddings().embed_documents([d["text"] for d in changed])
    fresh = {d["id"]: make_entry(d["text"], v) for d, v in zip(changed, vectors)}
    # Rebuilt from the current documents, so deleted facts leave the index too.
    write_index({d["id"]: fresh.get(d["id"]) or old[d["id"]] for d in docs})
    print(f"Indexed {len(docs)} documents ({len(changed)} embedded) in {config.SEARCH_INDEX_PATH.name}")


if __name__ == "__main__":
    run_ingestion()
