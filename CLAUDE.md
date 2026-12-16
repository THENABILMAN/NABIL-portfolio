# CLAUDE.md

Portfolio site for Mohammad Ali Nabil with an evidence-grounded "digital twin". Next.js frontend, FastAPI backend, deployed as two Vercel Services.

## Commands

```bash
npm run dev                                    # frontend on :3000
npm run typecheck
npm run build
python -m uvicorn main:app --app-dir backend --port 8000 --reload --reload-dir backend
python backend/tests/test_rag.py               # offline; run after any backend or knowledge change
python backend/export_canonical.py             # regenerate src/data/*.json
python backend/ingest.py                       # re-index MongoDB (writes to the live collection; ask first)
```

The conda env `nabport` has the Python dependencies. `backend/ingest.py` also needs `backend/requirements-ingest.txt`. ESLint is not set up, so there is no lint step.

Port 8000 may be taken by another local project. If so, run the backend elsewhere and set `BACKEND_INTERNAL_URL`.

## Layout

- `backend/knowledge/`: source of truth for every fact (YAML and markdown). `source-notes.md` is unstructured personal notes.
- `backend/knowledge_store.py`: loads the YAML, classifies queries, serves fast-path answers, lexical search.
- `backend/rag_service.py`: retrieval, the system prompt, generation, SSE streaming.
- `backend/main.py`: FastAPI routes and rate limiting.
- `backend/knowledge/case-studies/`: the three research-style write-ups. The twin searches them too.
- `src/data/canonical.json` and `src/data/case-studies.json`: generated from the knowledge. Never edit by hand.
- `src/lib/canonical.ts`: maps that JSON into the shapes components use.
- `src/lib/api.ts`: browser client for the twin. `src/lib/backend.ts`: server-side helpers.
- `src/app/api/chat/`: Next.js proxy routes to FastAPI.
- `src/components/`: one component per page section. `paper/` renders `/work/[slug]`.

## Rules that must hold

**Honesty is the product.** The site publicly promises that missing evidence is refused, not invented.

- Never upgrade a claim status. PLANNED is not built, EXPERIMENTAL is not expert, LEARNING is not professional experience. Don't call FITMAN production, and don't cite the `<300ms` or `<200ms` latency figures: they are unverified (see `docs/claims.md`).
- The twin must refuse rather than guess. A refusal has `grounded: false` and no sources.
- The twin is a portfolio agent, never "I am Mohammad Ali Nabil".
- Never add a fact about Nabil that isn't in the knowledge base. If a project claim seems wrong, flag it for Nabil rather than rewording it.
- `github:` in a project YAML must be a link that resolves publicly. Put unconfirmed URLs in `github_unverified_url`.

**Deployment constraints.** These broke production once.

- Vercel deploys `backend/` alone. Anything the API reads at runtime must live inside it, and modules import each other flat (`import config`, not `from backend import config`). `test_backend_runs_from_its_own_directory` guards this.
- Keep `backend/requirements.txt` to what the API imports. Ingest-only dependencies go in `requirements-ingest.txt`.
- The backend has no public route. Next.js reaches it through the `BACKEND_INTERNAL_URL` binding, which exists at runtime only, so read it inside functions. Trusting `X-Forwarded-For` is only safe while it stays private.
- `src/data/canonical.json` is public. Add new private fields to the exclusion list in `export_public_dict`.

**Routing.** Use `has_term` for matching in `classify_query`, never `in`: "bangla" must not match "Bangladesh". Project aliases are checked before contact, so "resume analyzer" isn't read as a request for the resume. Plain "jarvis" means JARVIS-MAN; the first JARVIS has to be asked for as "JARVIS Voice Assistant".

**Don't bump these without a plan:** `lucide-react` (v1 removed its brand icons) and `tailwindcss` (v4 needs a config migration).

## After changing knowledge

1. Edit the YAML.
2. Run `export_canonical.py`.
3. Run the tests.
4. Tell Nabil that `ingest.py` is needed for MongoDB to reflect the change. Lexical search picks it up on its own.

If a change touches routing, add the question to `backend/tests/eval_questions.json`. The test suite checks each `expected_entity`.

## Style

Liquid chrome: a silver studio background, ink `#101114`, red `#e2002f` for fills and very large type, and `red-ink` `#a3001f` for red text on silver, where the bright red fails WCAG AA. Zalando Sans Expanded for display, Instrument Sans for body, STIX Two Text for case study prose only. No eyebrow labels above headings, no card grids, no monospace as decoration.

The chrome objects are one raymarching shader in `src/lib/chrome/shader.ts`. Everyone gets the posters in `public/chrome/`; `Chrome.tsx` goes live only with a mouse, a GPU and no reduced-motion setting, lowers its resolution when frames are slow, and stops drawing once it settles. After changing the shader, run `scripts/render-chrome.mjs`, or the live object will jump away from its poster.

Motion in CSS belongs inside `prefers-reduced-motion: no-preference`. Keep `@/lib/canonical` and `@/lib/caseStudies` out of client components so the knowledge stays out of the browser bundle.
