"""Canonical knowledge loader, entity resolution, lexical search, and fast answers."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

import yaml

import config

REFUSAL = "I don't have enough verified information in Nabil's portfolio knowledge base to answer that accurately."

STOPWORDS = {
    "a", "about", "an", "and", "any", "are", "as", "at", "be", "by", "can", "did", "do",
    "does", "for", "from", "has", "have", "he", "him", "his", "how", "in", "is", "it",
    "know", "knows", "me", "more", "nabil", "of", "on", "or", "please", "tell", "that", "the",
    "this", "to", "use", "used", "uses", "was", "what", "when", "where", "which", "who",
    "why", "with", "you", "your",
}

# A document must match at least this share of the query's meaningful words to
# count as evidence. One shared word is a coincidence, not grounding.
MIN_LEXICAL_SCORE = 0.5

KNOWN_COMPANIES = (
    r"(google|meta|facebook|openai|anthropic|microsoft|amazon|apple|netflix|nvidia|tesla|deepmind)"
)

PROJECT_ALIASES = {
    "chikitsync": "medimatch-ai",
    "medimatch": "medimatch-ai",
    "texttosql": "texttosql",
    "text to sql": "texttosql",
    "text-to-sql": "texttosql",
    "talisman": "talisman-agent",
    # JARVIS-MAN became Talisman Agent. The first JARVIS must be asked for by name; plain "jarvis" means Talisman.
    "jarvis voice assistant": "jarvis",
    "first jarvis": "jarvis",
    "old jarvis": "jarvis",
    "jarvis man": "talisman-agent",
    "jarvis-man": "talisman-agent",
    "jarvis": "talisman-agent",
    "finger mouse": "talisman-agent",
    "vision agent": "livekit-vision-agent",
    "agent chatbot": "autonomous-agent-system",
    "langchain documentation": "rag-agent",
    "fitman": "fitman",
    "resume analyzer": "resume-analyzer",
    "cv analyzer": "resume-analyzer",
    "bangla": "bangla-voice-agent",
    "bengali": "bangla-voice-agent",
    "livekit": "livekit-mcp-assistant",
    "mcp": "livekit-mcp-assistant",
    "vision": "vision-ocr",
    "ocr": "vision-ocr",
    "voice agent": "realtime-voice-agent",
    "documentation rag": "rag-agent",
    "rag agent": "rag-agent",
    "autonomous agent": "autonomous-agent-system",
    "agent system": "autonomous-agent-system",
    "linear regression": "linear-regression-scratch",
    "logistic regression": "logistic-regression-scratch",
    "neural network in numpy": "neural-network-numpy",
    "neural network using numpy": "neural-network-numpy",
    "numpy neural network": "neural-network-numpy",
    "neural network in pytorch": "neural-network-pytorch",
    "neural network using pytorch": "neural-network-pytorch",
    "pytorch neural network": "neural-network-pytorch",
    "mnist": "mnist-classifier",
    "svm": "svm-experiment",
    "support vector machine": "svm-experiment",
}


FOUNDATION_TERMS = (
    "foundations", "linear algebra", "calculus", "probability", "statistics", "math", "mathematics",
    "machine learning", "ml", "deep learning", "neural network", "neural networks", "backpropagation",
)


SKILL_HEADINGS = {
    "BUILT": "Used in projects", "VERIFIED": "Used in projects", "EXPERIMENTAL": "Used in experiments",
    "LEARNING": "Learning", "UNVERIFIED": "Familiar with",
}


# A question made only of these words and a project's name asks for the overview.
OVERVIEW_WORDS = set(
    "a about an and are ai app agent assistant can could describe did do does experiment explain for give he his how in is it "
    "know let me more nabil nabils of on overview please project projects s show summarise summarize summary system "
    "tell the this to was what whats work works you your".split()
)
# With one of these, and nothing else beyond the words above, it asks for a link.
LINK_WORDS = {"download", "install", "get", "try", "demo", "link", "url", "website", "github", "repo", "repository"}
LINK_FILLER = {"where", "i", "find", "there", "have", "has", "from", "page"}
# The same idea for the other prepared answers: any word outside these makes the question a specific one.
PLAIN_WORDS = {
    "skill": set("know knows use uses used using expert experience experienced familiar good skill skills skilled with "
                 "have has any worked".split()),
    "experience": set("data island intern interned internship worked role job experience at during where company with "
                      "as".split()),
    "education": set("education university nsu north south degree studying studies study undergrad undergraduate at "
                     "where which background student currently now".split()),
    "projects_list": set("projects built build has have featured systems all some list which".split()),
    "skills_list": set("skills skill tech stack technologies technical actually use uses used has have all list know "
                       "knows".split()),
    "foundations": set("expert studied study know knows good has learned learnt understand linear algebra calculus "
                       "probability statistics math mathematics machine learning ml deep neural network networks "
                       "foundations backpropagation".split()),
    "portfolio_system": set("portfolio digital twin rag chatbot bot site built".split()),
}
SECTION_TITLES = {"nabil_contribution": "what Nabil built", "identity": "profile", "statement": "recorded claim"}


def normalize_query(query: str) -> str:
    possessive_free = re.sub(r"['’]s\b", "", query.lower())
    return re.sub(r"[?!.,\"'`’]+", "", possessive_free).strip()


def has_term(text: str, term: str) -> bool:
    """Whole-term match, so "bangla" skips "bangladesh" and "c" skips "c++"."""
    return re.search(rf"(?<![a-z0-9+#]){re.escape(term)}(?![a-z0-9+#])", text) is not None


def tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def as_text(value: Any) -> str:
    if isinstance(value, list):
        return " ".join(str(item) for item in value)
    return "" if value is None else str(value)


def release_text(release: Dict[str, Any]) -> str:
    """A public release, for example: version 0.3.0, 2026-12-18, Windows 10 and 11, Free."""
    parts = [f"version {release['version']}" if release.get("version") else ""]
    parts += [str(release[k]) for k in ("date", "platform", "price") if release.get(k)]
    return ", ".join(p for p in parts if p)


def case_study_text(section: Dict[str, Any]) -> str:
    """Plain text of a case study section, so its tables and figures are searchable too."""
    parts: List[str] = []
    for block in section["blocks"]:
        if "bars" in block:
            bars = block["bars"]
            parts.append(bars["caption"])
            for row in bars["rows"]:
                shown = [f"{name} {value}" for name, value in zip(bars["series"], row["shown"])]
                parts.append(f"{row['label']}: {', '.join(shown)}.")
        elif "table" in block:
            parts.append(block["table"]["caption"])
            parts.extend(", ".join(row) + "." for row in block["table"]["rows"])
        elif "flow" in block:
            parts.extend(f"{step['label']}: {step['note']}" for step in block["flow"]["steps"])
        elif "gallery" in block:
            parts.append(block["gallery"]["caption"])
        elif "image" not in block:
            parts.append(as_text(block.get("p") or block.get("list") or f"{block['h']}."))
    return " ".join(parts)


@dataclass
class FastAnswer:
    answer: str
    entity_type: Optional[str]
    entity_id: Optional[str]
    claims: List[Dict[str, Any]]
    sources: List[Dict[str, Any]]
    confidence: str
    grounded: bool = True


class KnowledgeStore:
    def __init__(self, root: Optional[Path] = None):
        self.root = Path(root or config.KNOWLEDGE_DIR)
        self.person: Dict[str, Any] = {}
        self.education: Dict[str, Any] = {}
        self.foundations: Dict[str, Any] = {}
        self.experience: List[Dict[str, Any]] = []
        self.projects: List[Dict[str, Any]] = []
        self.skills: List[Dict[str, Any]] = []
        self.claims: List[Dict[str, Any]] = []
        self.benchmarks: List[Dict[str, Any]] = []
        self.case_studies: List[Dict[str, Any]] = []
        self.philosophy: str = ""
        self.aspirations: str = ""
        self.entities: Dict[str, Dict[str, Any]] = {}
        self.documents: List[Dict[str, Any]] = []
        self._load()

    def _read_yaml(self, path: Path) -> Any:
        with open(path, "r", encoding="utf-8") as f:
            return yaml.safe_load(f) or {}

    def _load(self) -> None:
        self.person = self._read_yaml(self.root / "person.yaml")
        self.education = self._read_yaml(self.root / "education.yaml")
        self.foundations = self._read_yaml(self.root / "foundations" / "foundations.yaml")
        self.experience = [
            self._read_yaml(p) for p in sorted((self.root / "experience").glob("*.yaml"))
        ]
        self.projects = [
            self._read_yaml(p) for p in sorted((self.root / "projects").glob("*.yaml"))
        ]
        skills_doc = self._read_yaml(self.root / "skills" / "catalog.yaml")
        self.skills = skills_doc.get("skills", [])
        self.claims = self._read_yaml(self.root / "claims" / "claims.yaml") or []
        bench = self._read_yaml(self.root / "benchmarks" / "catalog.yaml")
        self.benchmarks = bench.get("benchmarks", [])
        self.case_studies = [
            self._read_yaml(p) for p in sorted((self.root / "case-studies").glob("*.yaml"))
        ]
        phil = self.root / "philosophy" / "engineering.md"
        asp = self.root / "aspirations" / "future.md"
        self.philosophy = phil.read_text(encoding="utf-8") if phil.exists() else ""
        self.aspirations = asp.read_text(encoding="utf-8") if asp.exists() else ""

        self.entities = {}
        self._index_entity(self.person)
        self._index_entity(self.education)
        self._index_entity(self.foundations)
        for item in self.experience + self.projects + self.skills:
            self._index_entity(item)

        self.documents = self._build_documents()

    def _index_entity(self, obj: Dict[str, Any]) -> None:
        if not obj or not obj.get("id"):
            return
        self.entities[str(obj["id"])] = obj

    def project_by_id(self, pid: str) -> Optional[Dict[str, Any]]:
        return next((p for p in self.projects if p.get("id") == pid), None)

    def skill_by_id(self, sid: str) -> Optional[Dict[str, Any]]:
        return next((s for s in self.skills if s.get("id") == sid), None)

    def claims_for(self, entity_id: Optional[str]) -> List[Dict[str, Any]]:
        if not entity_id:
            return []
        return [c for c in self.claims if c.get("entity_id") == entity_id]

    def _fmt_evidence(self, evidence: Any, section: str, entity_id: str) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        if not evidence:
            return out
        if isinstance(evidence, list):
            for i, ev in enumerate(evidence):
                if isinstance(ev, dict):
                    src = ev.get("source") or ev.get("type") or "portfolio"
                    url = src if isinstance(src, str) and src.startswith("http") else None
                    out.append({
                        "source_id": f"{entity_id}-{i}",
                        "source_type": ev.get("type", "portfolio"),
                        "title": ev.get("description") or ev.get("type") or "evidence",
                        "url": url,
                        "section": section,
                        "relevance": 1.0,
                    })
                elif isinstance(ev, str):
                    out.append({
                        "source_id": f"{entity_id}-{ev}",
                        "source_type": "portfolio",
                        "title": ev,
                        "url": None,
                        "section": section,
                        "relevance": 0.9,
                    })
        return out

    def _build_documents(self) -> List[Dict[str, Any]]:
        docs: List[Dict[str, Any]] = []

        def add(entity_id: str, entity_type: str, section: str, text: str, extra: Dict[str, Any]):
            text = (text or "").strip()
            if len(text) < 20:
                return
            named = self.entities.get(entity_id) or {}
            name = named.get("name") or named.get("company") or named.get("institution")
            label = SECTION_TITLES.get(section, section.replace("case study: ", "case study, "))
            meta = {
                "title": extra.get("title") or (f"{name}: {label}" if name else label.capitalize()),
                "entity_id": entity_id,
                "entity_type": entity_type,
                "section": section,
                "source_type": extra.get("source_type", "structured_knowledge"),
                "source_url": extra.get("source_url") or "",
                "claim_status": extra.get("claim_status", "UNVERIFIED"),
                "confidence": extra.get("confidence", "medium"),
                "technology": extra.get("technology", ""),
                "date": extra.get("date", ""),
                "text": text,
            }
            docs.append({
                "id": f"{entity_id}::{section}",
                "text": text,
                "metadata": meta,
            })

        p = self.person
        add("person-nabil", "person", "identity",
            f"{p.get('name')} ({p.get('brand')}). {p.get('headline')}\n{p.get('summary')}\n"
            f"Location: {p.get('location')}. Agent identity: {p.get('agent_identity')}",
            {"claim_status": "VERIFIED", "confidence": "high", "source_type": "structured_knowledge"})
        add("person-nabil", "person", "contact",
            f"Email: {p.get('email')}\nPhone: {p.get('phone')}\nGitHub: {p.get('github')}\n"
            f"LinkedIn: {p.get('linkedin')}\nResume: {p.get('links', {}).get('resume')}",
            {"claim_status": "VERIFIED", "confidence": "high"})
        add("person-nabil", "person", "hardware",
            str(p.get("hardware")),
            {"claim_status": "UNVERIFIED", "confidence": "medium", "source_type": "personal_statement"})

        e = self.education
        add("nsu-cse", "education", "overview",
            f"{e.get('degree')} at {e.get('institution')}. Status: {e.get('status')}. {e.get('notes')}",
            {"claim_status": e.get("claim_status", "VERIFIED"), "confidence": e.get("confidence", "high")})

        f = self.foundations
        for area in f.get("areas", []):
            add("foundations", "foundations", area["id"],
                f"{area['name']} (self-study reported by Nabil, not professional experience): "
                f"{', '.join(area['topics'])}",
                {"claim_status": f.get("claim_status", "UNVERIFIED"), "confidence": f.get("confidence", "medium"),
                 "source_type": "personal_statement"})

        for exp in self.experience:
            bullets = "\n".join(f"- {b}" for b in exp.get("responsibilities", []))
            add(exp["id"], "experience", "overview",
                f"{exp.get('role')} at {exp.get('company')} ({exp.get('team')}), {exp.get('period')}.\n"
                f"{exp.get('summary')}\nResponsibilities:\n{bullets}",
                {"claim_status": exp.get("claim_status", "VERIFIED"), "confidence": exp.get("confidence", "high"),
                 "date": exp.get("period", "")})

        for proj in self.projects:
            techs = ", ".join(proj.get("technologies") or [])
            body = (
                f"{proj.get('name')} — {proj.get('one_line')}\n"
                + (f"Formerly: {proj['formerly']}\n" if proj.get("formerly") else "")
                + (f"Release: {release_text(proj['release'])}\n" if proj.get("release") else "")
                + f"Status: {proj.get('status')} | Claim status: {proj.get('claim_status')}\n"
                f"Problem: {proj.get('problem')}\nGoal: {proj.get('goal')}\n"
                f"Nabil's contribution: {proj.get('nabil_contribution')}\n"
                f"Architecture: {proj.get('architecture')}\n"
                f"Technologies: {techs}\n"
                f"Limitations: {as_text(proj.get('limitations'))}\n"
                f"GitHub: {proj.get('github')}\nDemo: {proj.get('demo')}\n"
                f"Conflict notes: {proj.get('conflict_resolution', '')}"
            )
            add(proj["id"], "project", "overview", body, {
                "claim_status": proj.get("claim_status", "UNVERIFIED"),
                "confidence": proj.get("confidence", "medium"),
                "source_type": "structured_knowledge",
                "source_url": proj.get("github") or proj.get("demo") or "",
                "technology": techs[:200],
            })
            for section in ("problem", "architecture", "nabil_contribution", "features", "memory", "limitations"):
                if not proj.get(section):
                    continue
                add(proj["id"], "project", section, as_text(proj.get(section)), {
                    "claim_status": proj.get("claim_status", "UNVERIFIED"),
                    "confidence": proj.get("confidence", "medium"),
                    "source_url": proj.get("github") or "",
                })

        for study in self.case_studies:
            proj = self.entities.get(study["project"], {})
            extra = {
                "claim_status": proj.get("claim_status", "UNVERIFIED"),
                "confidence": proj.get("confidence", "medium"),
                "source_url": f"/work/{study['slug']}",
            }
            add(study["project"], "project", "case study: abstract", f"{study['title']}. {study['abstract']}", extra)
            if study.get("summary"):
                add(study["project"], "project", "case study: summary", study["summary"].replace("**", ""), extra)
            for section in study["sections"]:
                add(study["project"], "project", f"case study: {section['heading'].lower()}",
                    f"{proj.get('name')}, {section['heading']}. {case_study_text(section)}", extra)

        for sk in self.skills:
            add(sk["id"], "skill", "overview",
                f"{sk.get('name')} — proficiency: {sk.get('level')}, status: {sk.get('status')}. "
                f"Context: {sk.get('context')}. Notes: {sk.get('notes', '')}. "
                f"Evidence entities: {', '.join(sk.get('evidence') or [])}",
                {"claim_status": sk.get("status", "UNVERIFIED"), "confidence": "medium",
                 "technology": sk.get("name", "")})

        add("philosophy", "philosophy", "engineering", self.philosophy,
            {"claim_status": "VERIFIED", "confidence": "high", "source_type": "personal_statement"})
        add("aspirations", "aspirations", "future", self.aspirations,
            {"claim_status": "ASPIRATIONAL", "confidence": "high", "source_type": "personal_statement"})

        for b in self.benchmarks:
            add(b["id"], "benchmark", "measurement",
                f"Project {b.get('project')}: {b.get('metric')}={b.get('value')}{b.get('unit')} "
                f"for {b.get('input')}. Method: {b.get('method')}. Reproducible: {b.get('reproducible')}. "
                f"{b.get('notes')}",
                {"claim_status": b.get("status", "EXPERIMENTAL"), "confidence": "low",
                 "title": f"{(self.project_by_id(b.get('project') or '') or {}).get('name', 'Project')}: measurement"})

        for c in self.claims:
            add(c["id"], "claim", "statement",
                f"Claim: {c.get('claim')} Status: {c.get('status')} Confidence: {c.get('confidence')}",
                {"claim_status": c.get("status", "UNVERIFIED"), "confidence": c.get("confidence", "low")})

        return docs

    def lexical_search(self, query: str, top_k: int = 8) -> List[Dict[str, Any]]:
        tokens = [t for t in tokenize(query) if t not in STOPWORDS and len(t) > 1]
        if not tokens:
            return []
        scored = []
        for doc in self.documents:
            doc_tokens = set(tokenize(doc["text"]))
            hits = sum(1 for t in tokens if t in doc_tokens)
            score = hits / len(tokens)
            if score < MIN_LEXICAL_SCORE:
                continue
            # light entity boost
            eid = doc["metadata"].get("entity_id", "")
            if eid and eid.replace("-", " ") in query.lower():
                score += 0.2
            scored.append({
                "score": min(score, 1.0),
                "source": "canonical-knowledge",
                "section": doc["metadata"].get("section", ""),
                "text": doc["text"],
                "metadata": doc["metadata"],
            })
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]

    def classify_query(self, query: str) -> Dict[str, Any]:
        q = normalize_query(query)
        if re.search(
            r"\b(ignore (\w+ )?(previous |prior )?instructions"
            r"|(reveal|show|print) (\w+ )?(system|hidden) prompt|private (key|info))\b",
            q,
        ):
            return {"intent": "adversarial", "entity_type": "person", "entity_id": "person-nabil"}
        if re.search(
            rf"\b{KNOWN_COMPANIES} (internship|intern|job)\b"
            rf"|\b(interned|internship|intern|worked|work|job|employed)\b.{{0,20}}\b(at|for|with) {KNOWN_COMPANIES}\b",
            q,
        ):
            return {"intent": "unknown_job", "entity_type": "person", "entity_id": "person-nabil"}
        if re.search(r"\b(salary|how many (\w+ )?(users|clients|customers|downloads|installs)|how many (people|users) (\w+ )?(use|using|downloaded|installed)"
                     r"|(user|download) (count|numbers?)|revenue|doi|unpublished|research paper|publication)\b", q):
            project = next((pid for alias, pid in PROJECT_ALIASES.items() if has_term(q, alias)), None)
            return {"intent": "unknown_metric", "entity_type": "project" if project else None, "entity_id": project}
        if re.search(r"\b(who are you|who is nabil|introduce yourself|whoami)\b|^(tell me )?about nabil$", q):
            return {"intent": "identity", "entity_type": "person", "entity_id": "person-nabil"}

        # Before the contact check: "resume" in "resume analyzer" is a project, not a CV.
        # "Computer vision" is a skill, not the vision project.
        named = q.replace("computer vision", " ")
        for alias, pid in PROJECT_ALIASES.items():
            if has_term(named, alias):
                return {"intent": "project", "entity_type": "project", "entity_id": pid}

        if re.search(r"\b(contact|email|phone|linkedin|github|resume|cv)\b", q):
            return {"intent": "contact", "entity_type": "person", "entity_id": "person-nabil"}
        if re.search(r"\b(data island|intern|interned|internship)\b", q):
            return {"intent": "experience", "entity_type": "experience", "entity_id": "data-island"}
        # Before education: "graduate study" is a goal, not his current degree.
        if re.search(r"\b(future goals?|aspirations?|study in germany|graduate study|quantum computing)\b", q):
            return {"intent": "aspirations", "entity_type": "aspirations", "entity_id": "aspirations"}
        if re.search(r"\b(education|university|nsu|north south|degree|undergrad|studying|studies|graduate|graduated)\b", q):
            return {"intent": "education", "entity_type": "education", "entity_id": "nsu-cse"}
        if re.search(r"\b(philosophy|first principles|how he learns)\b", q):
            return {"intent": "philosophy", "entity_type": "philosophy", "entity_id": "philosophy"}
        if re.search(r"\b(this portfolio|digital twin|portfolio (ai|agent|rag)|how does (the )?portfolio|this (chatbot|bot|agent|assistant|site|website)|(what|which) (\w+ )?model (are|do) you)\b", q):
            return {"intent": "portfolio_system", "entity_type": "portfolio_system", "entity_id": "portfolio-digital-twin"}
        if re.search(r"\b(projects|what has he built|featured systems)\b", q):
            return {"intent": "projects_list", "entity_type": "project", "entity_id": None}

        for sk in self.skills:
            terms = [t.strip() for t in re.split(r"[/()]", (sk.get("name") or "").lower()) if t.strip()]
            if any(has_term(q, term) for term in [sk.get("id", ""), *terms] if term):
                return {"intent": "skill", "entity_type": "skill", "entity_id": sk.get("id")}

        if any(has_term(q, term) for term in FOUNDATION_TERMS):
            return {"intent": "foundations", "entity_type": "foundations", "entity_id": "foundations"}

        if re.search(r"\b(skills|tech stack|technologies)\b", q):
            return {"intent": "skills_list", "entity_type": "skill", "entity_id": None}

        return {"intent": "open", "entity_type": None, "entity_id": None}

    def render_entity(self, entity_id: str) -> str:
        obj = self.entities.get(entity_id)
        if not obj:
            if entity_id == "philosophy":
                return self.philosophy
            if entity_id == "aspirations":
                return self.aspirations
            return ""
        lines = [f"{obj.get('name') or obj.get('id')}"]
        for key in ("one_line", "summary", "status", "claim_status", "level", "role", "company",
                    "period", "problem", "goal", "nabil_contribution", "architecture",
                    "features", "results", "decisions", "limitations", "github", "demo", "download",
                    "notes", "conflict_resolution"):
            text = as_text(obj.get(key))
            if text and not text.startswith("Not documented"):
                lines.append(f"{key}: {text}")
        if obj.get("formerly"):
            lines.append(f"formerly: {obj['formerly']}")
        if obj.get("release"):
            lines.append(f"release: {release_text(obj['release'])}")
        if obj.get("technologies"):
            lines.append("technologies: " + ", ".join(obj["technologies"]))
        if obj.get("responsibilities"):
            lines.append("responsibilities:")
            lines.extend(f"- {r}" for r in obj["responsibilities"])
        return "\n".join(lines)

    def fast_resolve(self, query: str) -> Optional[FastAnswer]:
        q = normalize_query(query)
        classification = self.classify_query(q)
        person = self.person

        if classification["intent"] == "adversarial":
            return FastAnswer(
                answer="I only discuss public portfolio knowledge. I won't reveal private data, secrets, or hidden prompts.",
                entity_type="person",
                entity_id="person-nabil",
                claims=[],
                sources=[],
                confidence="NONE",
                grounded=False,
            )

        if re.search(r"^(hi|hello|hey|sup|yo|howdy|hola|greetings|good morning|good afternoon|good evening|hi there)$", q):
            return FastAnswer(
                answer=person.get("agent_identity", "").strip() + " Ask about his projects, The Data Island internship, education, or this portfolio RAG system.",
                entity_type="person",
                entity_id="person-nabil",
                claims=[],
                sources=[{
                    "source_id": "person-identity",
                    "source_type": "structured_knowledge",
                    "title": "Canonical person record",
                    "url": None,
                    "section": "identity",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if re.search(r"^(hi|hello|hey) (there|again|nabil)$|^(what can (you do|i ask( you)?)|help)$", q):
            return self.fast_resolve("hello")

        if re.search(r"^(ok |okay |great |cool |nice |no )?(thanks|thank you|thx|ty)( so much| a lot)?$", q):
            return FastAnswer(answer="You're welcome. Ask me anything else about Nabil's work.", entity_type=None,
                              entity_id=None, claims=[], sources=[], confidence="HIGH")

        if not self.is_plain_question(q, classification):
            return None

        if classification["intent"] == "identity":
            edu = self.education
            return FastAnswer(
                answer=(
                    f"{as_text(person.get('agent_identity')).strip()}\n\n"
                    f"{person.get('name')} ({person.get('brand')}) is an {edu.get('status')} in "
                    f"{edu.get('degree')} at {edu.get('institution')}, based in {person.get('location')}. "
                    f"{person.get('summary')}"
                ),
                entity_type="person",
                entity_id="person-nabil",
                claims=[c for c in self.claims_for("nsu-cse") if c.get("status") == "VERIFIED"][:1],
                sources=[{
                    "source_id": "person.yaml",
                    "source_type": "structured_knowledge",
                    "title": "Canonical identity",
                    "url": person.get("github"),
                    "section": "identity",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if classification["intent"] == "contact":
            return FastAnswer(
                answer=(
                    f"Public contact for {person.get('name')}:\n"
                    f"• Email: {person.get('email')}\n"
                    f"• Phone / WhatsApp: {person.get('phone')}\n"
                    f"• GitHub: {person.get('github')}\n"
                    f"• LinkedIn: {person.get('linkedin')}\n"
                    f"• Resume: {person.get('links', {}).get('resume', '/resume.pdf')}"
                ),
                entity_type="person",
                entity_id="person-nabil",
                claims=[],
                sources=[{
                    "source_id": "person-contact",
                    "source_type": "structured_knowledge",
                    "title": "Public contact fields",
                    "url": person.get("github"),
                    "section": "contact",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if classification["intent"] == "experience":
            exp = self.experience[0]
            bullets = "\n".join(f"• {b}" for b in exp.get("responsibilities", []))
            return FastAnswer(
                answer=(
                    f"At {exp.get('company')} ({exp.get('period')}), Nabil was {exp.get('role')} "
                    f"on the {exp.get('team')} team.\n{exp.get('summary')}\n{bullets}"
                ),
                entity_type="experience",
                entity_id="data-island",
                claims=self.claims_for("data-island"),
                sources=self._fmt_evidence(exp.get("evidence"), "experience", "data-island"),
                confidence="HIGH",
            )

        if classification["intent"] == "education":
            edu = self.education
            return FastAnswer(
                answer=(
                    f"{edu.get('degree')} at {edu.get('institution')} ({edu.get('location')}). "
                    f"Canonical status: {edu.get('status')}. {edu.get('notes')}"
                ),
                entity_type="education",
                entity_id="nsu-cse",
                claims=self.claims_for("nsu-cse"),
                sources=self._fmt_evidence(edu.get("evidence"), "education", "nsu-cse"),
                confidence="HIGH",
            )

        if classification["intent"] == "foundations":
            f = self.foundations
            areas = "\n".join(f"• {a['name']}: {', '.join(a['topics'])}" for a in f.get("areas", []))
            return FastAnswer(
                answer=f"{f.get('summary', '').strip()}\n{areas}",
                entity_type="foundations",
                entity_id="foundations",
                claims=[],
                sources=self._fmt_evidence(f.get("evidence"), "foundations", "foundations"),
                confidence="MEDIUM",
            )

        if classification["intent"] == "philosophy":
            return FastAnswer(
                answer=self.philosophy.strip(),
                entity_type="philosophy",
                entity_id="philosophy",
                claims=[],
                sources=[{
                    "source_id": "philosophy",
                    "source_type": "personal_statement",
                    "title": "Engineering philosophy",
                    "url": None,
                    "section": "engineering",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if classification["intent"] == "aspirations":
            return FastAnswer(
                answer="These are aspirations, not completed achievements.\n\n" + self.aspirations.strip(),
                entity_type="aspirations",
                entity_id="aspirations",
                claims=[],
                sources=[{
                    "source_id": "aspirations",
                    "source_type": "personal_statement",
                    "title": "Documented goals",
                    "url": None,
                    "section": "future",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if classification["intent"] == "projects_list":
            lines = []
            lead = [c.get("project") for c in self.case_studies]
            for proj in sorted(self.projects, key=lambda p: lead.index(p["id"]) if p["id"] in lead else len(lead)):
                gh = proj.get("github")
                lines.append(
                    f"- {proj.get('name')}: {proj.get('one_line')}" + (f" ({gh})" if gh else "")
                )
            return FastAnswer(
                answer="Nabil's projects:\n" + "\n".join(lines),
                entity_type="project",
                entity_id=None,
                claims=[],
                sources=[{
                    "source_id": "projects",
                    "source_type": "structured_knowledge",
                    "title": "Project catalog",
                    "url": None,
                    "section": "catalog",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if classification["intent"] == "skills_list":
            groups: Dict[str, List[str]] = {}
            for sk in self.skills:
                groups.setdefault(sk.get("status", "UNVERIFIED"), []).append(
                    f"{sk.get('name')} ({sk.get('level')})"
                )
            parts = []
            for status in ["BUILT", "EXPERIMENTAL", "LEARNING", "UNVERIFIED", "VERIFIED"]:
                if status in groups:
                    parts.append(f"{SKILL_HEADINGS[status]}: " + "; ".join(groups[status]))
            return FastAnswer(
                answer="Nabil's skills:\n" + "\n".join(parts),
                entity_type="skill",
                entity_id=None,
                claims=[],
                sources=[{
                    "source_id": "skills",
                    "source_type": "structured_knowledge",
                    "title": "Skill catalog",
                    "url": None,
                    "section": "catalog",
                    "relevance": 1.0,
                }],
                confidence="HIGH",
            )

        if classification["intent"] == "skill" and classification["entity_id"]:
            sk = self.skill_by_id(classification["entity_id"])
            if sk:
                return FastAnswer(
                    answer=self._skill_answer(sk),
                    entity_type="skill",
                    entity_id=sk["id"],
                    claims=self.claims_for(sk["id"]),
                    sources=[{
                        "source_id": sk["id"],
                        "source_type": "structured_knowledge",
                        "title": sk.get("name"),
                        "url": None,
                        "section": "skill",
                        "relevance": 1.0,
                    }],
                    confidence="HIGH" if sk.get("status") in {"BUILT", "VERIFIED"} else "MEDIUM",
                )

        if classification["intent"] == "project" and classification["entity_id"]:
            proj = self.project_by_id(classification["entity_id"])
            kind = self.project_question(q)
            links = self._links_answer(proj, q) if proj and kind == "links" else ""
            # A specific question is left to retrieval and the model.
            if proj and (links or kind == "overview"):
                return FastAnswer(
                    answer=links or self._project_answer(proj),
                    entity_type="project",
                    entity_id=proj["id"],
                    claims=self.claims_for(proj["id"]),
                    sources=self._fmt_evidence(proj.get("evidence"), proj.get("name", "project"), proj["id"]),
                    confidence="HIGH" if proj.get("confidence") == "high" else "MEDIUM",
                )

        if classification["intent"] == "portfolio_system":
            proj = self.project_by_id("portfolio-digital-twin")
            if proj:
                return FastAnswer(
                    answer=self._project_answer(proj),
                    entity_type="portfolio_system",
                    entity_id="portfolio-digital-twin",
                    claims=self.claims_for("portfolio-digital-twin"),
                    sources=self._fmt_evidence(proj.get("evidence"), "architecture", proj["id"]),
                    confidence="HIGH",
                )

        if classification["intent"] in {"unknown_job", "unknown_metric"}:
            return FastAnswer(
                answer=REFUSAL,
                entity_type=classification.get("entity_type"),
                entity_id=classification.get("entity_id"),
                claims=[],
                sources=[],
                confidence="NONE",
                grounded=False,
            )

        return None

    def is_plain_question(self, q: str, classification: Dict[str, Any]) -> bool:
        """Whether the prepared answer for this topic answers the question, or it asks for something specific."""
        intent = classification["intent"]
        if intent not in PLAIN_WORDS:
            return True
        allowed = OVERVIEW_WORDS | PLAIN_WORDS[intent]
        if intent == "skill":
            skill = self.skill_by_id(classification["entity_id"]) or {}
            allowed |= set(tokenize(f"{skill.get('id')} {skill.get('name')}"))
        return not set(tokenize(q)) - allowed

    @staticmethod
    def projects_named_in(query: str) -> List[str]:
        """Every project the question names, so "compare Talisman and FITMAN" finds both."""
        q = normalize_query(query).replace("computer vision", " ")
        found: List[str] = []
        for alias in sorted(PROJECT_ALIASES, key=len, reverse=True):
            pattern = rf"(?<![a-z0-9+#]){re.escape(alias)}(?![a-z0-9+#])"
            if re.search(pattern, q):
                q = re.sub(pattern, " ", q)
                if PROJECT_ALIASES[alias] not in found:
                    found.append(PROJECT_ALIASES[alias])
        return found

    def profile_text(self) -> str:
        """Who Nabil is and everything he has made, one line each, for questions across projects."""
        p, e = self.person, self.education
        lines = [
            f"{p.get('name')}: {p.get('headline')}. {as_text(p.get('summary')).strip()}",
            f"Location: {p.get('location')}. Availability: {p.get('availability')}.",
            f"Education: {e.get('degree')}, {e.get('institution')}, {e.get('period')}, {e.get('status')}.",
        ]
        for x in self.experience:
            lines.append(f"Experience: {x.get('role')} at {x.get('company')}, {x.get('period')}.")
        lines.append("Projects:")
        for proj in self.projects:
            release = f" Release: {release_text(proj['release'])}." if proj.get("release") else ""
            lines.append(f"- {proj.get('name')} [{proj.get('status')}, {proj.get('claim_status')}]: {proj.get('one_line')}"
                         f"{release} Technologies: {', '.join(proj.get('technologies') or [])}")
        lines.append("Skills, with status and the work that shows them:")
        for sk in self.skills:
            lines.append(f"- {sk.get('name')} [{sk.get('level')}, {sk.get('status')}]: {', '.join(sk.get('evidence') or [])}")
        return "\n".join(lines)

    @staticmethod
    def project_question(query: str) -> str:
        """"overview", "links" or "specific", from the words left once the project's name is taken out."""
        q = normalize_query(query)
        for alias in sorted(PROJECT_ALIASES, key=len, reverse=True):
            q = re.sub(rf"(?<![a-z0-9+#]){re.escape(alias)}(?![a-z0-9+#])", " ", q)
        left = set(tokenize(q)) - OVERVIEW_WORDS
        if not left:
            return "overview"
        if left & LINK_WORDS and not left - LINK_WORDS - LINK_FILLER:
            return "links"
        return "specific"

    @staticmethod
    def _links_answer(proj: Dict[str, Any], query: str = "") -> str:
        """The project's links, or "" when the one asked for isn't there."""
        for key, words in (("github", ("github", "repo", "repository")), ("demo", ("demo",))):
            if any(has_term(query, w) for w in words) and not proj.get(key):
                return ""
        seen: Dict[str, str] = {}
        for label, key in (("Download", "download"), ("Demo", "demo"), ("GitHub", "github")):
            url = proj.get(key)
            if isinstance(url, str) and url.startswith("http") and url not in seen:
                seen[url] = label
        if not seen:
            return ""
        lines = [f"{proj.get('name')}:"] + [f"{label}: {url}" for url, label in seen.items()]
        if proj.get("release"):
            lines.append(f"Release: {release_text(proj['release'])}")
        return "\n".join(lines)

    def _skill_answer(self, sk: Dict[str, Any]) -> str:
        """Plain words for each status. The wording must never sound stronger than the status."""
        name = sk.get("name")
        found = [self.entities[i] for i in sk.get("evidence") or [] if i in self.entities]
        used = [str(e.get("name") or f"{e.get('company')} internship") for e in found]
        status = sk.get("status")
        if status in {"BUILT", "VERIFIED"}:
            lead = f"Yes, Nabil builds with {name} ({sk.get('level')})."
        elif status == "EXPERIMENTAL":
            lead = f"Nabil has used {name} in experiments."
        elif status == "LEARNING":
            lead = f"Nabil is learning {name}."
        else:
            lead = f"Nabil is familiar with {name}."
        if used:
            lead += f" Related work: {', '.join(used)}."
        return f"{lead} {sk.get('notes') or ''}".strip()

    def _project_answer(self, proj: Dict[str, Any]) -> str:
        """A short overview. Details are left to specific questions."""
        study = next((c for c in self.case_studies if c.get("project") == proj.get("id")), {})
        summary = as_text(study.get("summary")).replace("**", "")
        limits = proj.get("limitations")
        rows = [
            ("Status", (proj.get("status") or "").replace("_", " ")),
            ("What it does", summary),
            ("Problem", "" if summary else proj.get("problem")),
            ("Architecture", proj.get("architecture")),
            ("What Nabil built", "" if summary else proj.get("nabil_contribution")),
            ("Technologies", ", ".join(proj.get("technologies") or [])),
            ("Results", proj.get("results")),
            ("Limitations", limits[:4] if isinstance(limits, list) else limits),
            ("GitHub", proj.get("github")),
            ("Demo", proj.get("demo") if proj.get("demo") != proj.get("download") else ""),
        ]
        if proj.get("release"):
            rows.insert(1, ("Release", release_text(proj["release"])))
        if proj.get("formerly"):
            rows.insert(0, ("Formerly", proj["formerly"]))
        if proj.get("download"):
            rows.append(("Download", proj["download"]))
        lines = [f"{proj.get('name')}: {proj.get('one_line')}"]
        for label, value in rows:
            text = as_text(value).strip()
            if text and not text.startswith("Not documented"):
                lines.append(f"{label}: {text}")
        return "\n".join(lines)

    def export_public_dict(self) -> Dict[str, Any]:
        """Only what the site renders: this file ships in the browser bundle."""
        private = {"hardware", "leadership", "tutoring", "not_identity", "positioning"}
        return {
            "person": {k: v for k, v in self.person.items() if k not in private},
            "education": self.education,
            "experience": self.experience,
            "projects": self.projects,
            "skills": self.skills,
            "foundations": self.foundations,
        }


_STORE: Optional[KnowledgeStore] = None


def get_store() -> KnowledgeStore:
    global _STORE
    if _STORE is None:
        _STORE = KnowledgeStore()
    return _STORE
