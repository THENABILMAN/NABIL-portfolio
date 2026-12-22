"""Embeddings from OpenRouter, or a local server via EMBEDDING_URL, used for both indexing and search."""

import time
from typing import Any, List

import httpx

import config

MAX_ATTEMPTS = 3
TIMEOUT_SECONDS = 8.0
QUERY_TIMEOUT_SECONDS = 5.0
RETRYABLE = {429, 500, 502, 503, 504}


class Embeddings:
    def __init__(self) -> None:
        self.model = config.EMBEDDING_MODEL
        self.local = bool(config.EMBEDDING_URL)
        self.url = config.EMBEDDING_URL or f"{config.OPENROUTER_BASE_URL}/embeddings"

    def _parse(self, body: Any) -> List[List[float]]:
        if self.local:
            return body
        # OpenRouter reports some failures in a 200 response, and rows carry their own index.
        if "data" not in body:
            raise ValueError("OpenRouter returned no embeddings")
        return [row["embedding"] for row in sorted(body["data"], key=lambda row: row["index"])]

    def _embed(self, inputs: List[str], attempts: int, timeout: float = TIMEOUT_SECONDS) -> List[List[float]]:
        if self.local:
            headers, payload = {}, {"inputs": inputs, "truncate": True}
        else:
            headers = {"Authorization": f"Bearer {config.OPENROUTER_API_KEY}"}
            payload = {"model": self.model, "input": inputs}
        for attempt in range(attempts):
            last = attempt == attempts - 1
            try:
                res = httpx.post(
                    self.url,
                    headers=headers,
                    json=payload,
                    timeout=timeout,
                )
            except httpx.TransportError:
                if last:
                    raise
            else:
                if last or res.status_code not in RETRYABLE:
                    res.raise_for_status()
                    vectors = self._parse(res.json())
                    if len(vectors) != len(inputs) or any(len(v) != config.EMBEDDING_DIMENSIONS for v in vectors):
                        raise ValueError(f"{self.model} did not return {config.EMBEDDING_DIMENSIONS}-dimension vectors")
                    return vectors
            time.sleep(1 + attempt)
        raise RuntimeError("unreachable")

    def embed_documents(self, texts: List[str], batch_size: int = 16) -> List[List[float]]:
        embeddings: List[List[float]] = []
        for i in range(0, len(texts), batch_size):
            batch = [t if t.strip() else " " for t in texts[i : i + batch_size]]
            embeddings.extend(self._embed(batch, MAX_ATTEMPTS))
        return embeddings

    def embed_query(self, text: str) -> List[float]:
        # One attempt: a visitor is waiting, and lexical search covers a miss.
        return self._embed([text.strip() or "general query"], 1, QUERY_TIMEOUT_SECONDS)[0]
