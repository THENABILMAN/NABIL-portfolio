"""Export the public subset of the knowledge base for the Next.js frontend."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from knowledge_store import KnowledgeStore


def main() -> None:
    store = KnowledgeStore()
    # Case studies are a separate file so they stay out of the browser bundle.
    for name, payload in (("canonical", store.export_public_dict()), ("case-studies", store.case_studies)):
        out = ROOT / "src" / "data" / f"{name}.json"
        out.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
        print(f"Wrote {out}")


if __name__ == "__main__":
    main()
