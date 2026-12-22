"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Chrome from "@/components/chrome/Chrome";
import { queryDigitalTwin, TooManyQuestions } from "@/lib/api";
import type { ChatTurn, TwinResponse } from "@/types/portfolio";

const QUESTIONS = [
  "What is Talisman Agent?",
  "What is Chikitsync?",
  "How accurate is the finger mouse?",
  "Is FITMAN in production?",
  "What did Nabil do at The Data Island?",
  "Does Nabil know LoRA?",
];

interface Turn {
  id: number;
  question: string;
  state: "answering" | "done" | "failed" | "busy";
  answer: string;
  grounded: boolean;
  sources: TwinResponse["sources"];
}

function Sources({ turn }: { turn: Turn }) {
  if (turn.state !== "done") return null;
  if (!turn.grounded) return <p className="text-[16px] font-semibold text-red-ink">Not in the knowledge base</p>;
  const sources = turn.sources.flatMap((source) => {
    const label = source.title || source.section || source.source_id || source.source_type || source.source;
    return label ? [{ label, url: source.url }] : [];
  });
  if (sources.length === 0) return null;
  return (
    <>
      <h4 className="text-[16px] font-semibold text-red-ink">{sources.length === 1 ? "1 source" : `${sources.length} sources`}</h4>
      <ul className="mt-1 space-y-1 text-[16px] leading-snug">
        {sources.map((source, i) => (
          <li key={`${source.label}-${i}`}>
            {source.url ? (
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="link break-words">
                {source.label}
              </a>
            ) : (
              source.label
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Web and email addresses in an answer become links. A full stop after one is not part of it. */
function Linked({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>()]*[^\s<>().,;:!?]|[\w.+-]+@[\w-]+\.[\w.-]*\w|\/resume\.pdf)/g).map((part, i) => {
    if (i % 2 === 0) return part;
    const web = part.startsWith("http");
    const href = web || part.startsWith("/") ? part : `mailto:${part}`;
    return (
      <a key={i} href={href} className="link break-words" {...(web && { target: "_blank", rel: "noopener noreferrer" })}>
        {part}
      </a>
    );
  });
}

/** Project answers arrive as "Label: text" lines, so the labels are set apart. */
function Lines({ text }: { text: string }) {
  // The model is asked for plain text, but sometimes bolds a word anyway.
  return text.replaceAll("**", "").split("\n").map((line, i) => {
    const label = line.match(/^(Formerly|Status|Release|What it does|Problem|Architecture|What Nabil built|Technologies|Results|Limitations|GitHub|Demo|Download): /)?.[0];
    return (
      <Fragment key={i}>
        {i > 0 && "\n"}
        {label && <strong className="mt-3 block text-[16px] font-semibold">{label.slice(0, -2)}</strong>}
        <Linked text={label ? line.slice(label.length) : line} />
      </Fragment>
    );
  });
}

function Answer({ turn }: { turn: Turn }) {
  const text =
    turn.state === "failed"
      ? "The agent could not be reached. Try again in a minute."
      : turn.state === "busy"
        ? "That's a lot of questions at once. Wait a minute, then ask again."
        : turn.answer;
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-12">
      <h3 className="h3 break-words lg:col-span-4">{turn.question}</h3>
      <p
        className={`max-w-[62ch] whitespace-pre-line break-words lg:col-span-5 ${
          text.length > 260 ? "text-[18px] leading-[1.55]" : "text-[21px] leading-[1.45] sm:text-[23px]"
        }`}
      >
        {text ? <Lines text={text} /> : "Looking through the knowledge base…"}
      </p>
      <div className="lg:col-span-3">
        <Sources turn={turn} />
      </div>
    </div>
  );
}

export default function Agent() {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const answerRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const current = turns.at(-1);
  const answering = current?.state === "answering";

  const currentId = current?.id;

  // The answer opens above the question box, so bring it into view under the bar.
  useEffect(() => {
    if (currentId === undefined) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    answerRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }, [currentId]);

  const ask = async (raw: string) => {
    const question = raw.trim();
    if (!question || answering) return;
    const id = nextId.current++;
    const update = (change: (turn: Turn) => Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...change(turn) } : turn)));
    const history: ChatTurn[] = turns
      .filter((turn) => turn.state === "done")
      .flatMap((turn) => [
        { role: "user" as const, content: turn.question },
        { role: "assistant" as const, content: turn.answer },
      ])
      .slice(-8);

    setInput("");
    setTurns((all) => [...all, { id, question, state: "answering", answer: "", grounded: false, sources: [] }]);
    try {
      const result = await queryDigitalTwin(question, history, {
        onToken: (token) => update((turn) => ({ answer: turn.answer + token })),
      });
      // An outage is not a refusal, so it must not read as "not in the knowledge base".
      if (result.model === "unavailable") throw new Error("The backend is down");
      update(() => ({ state: "done", answer: result.answer, grounded: result.grounded, sources: result.sources }));
    } catch (error) {
      update(() => ({ state: error instanceof TooManyQuestions ? "busy" : "failed" }));
    }
  };

  return (
    <section id="agent" className="section overflow-x-clip">
      <div className="wrap">
        <div className="grid grid-cols-1 items-center gap-x-8 pb-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="h2">Ask the agent about my work</h2>
            <p className="lede mt-5">It answers from my project records and shows its sources. If something is not there, it says so.</p>
          </div>
          <Chrome object="voice" active={answering} sizes="40vw" className="hidden lg:col-span-5 lg:block" />
        </div>
      </div>

      <div className="wrap">
        <div ref={answerRef} aria-live="polite" aria-busy={answering} className={`scroll-mt-28 ${current ? "pb-12" : ""}`}>
          {current && <Answer turn={current} />}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void ask(input);
          }}
          className="flex items-center gap-2 rounded-full bg-ink p-2 pl-6 outline-3 outline-offset-4 outline-red focus-within:outline sm:p-3 sm:pl-9"
        >
          <label htmlFor="agent-question" className="sr-only">
            Your question for the portfolio agent
          </label>
          <input
            id="agent-question"
            type="text"
            value={input}
            maxLength={500}
            autoComplete="off"
            enterKeyHint="send"
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about a project or a skill"
            className="min-h-[52px] w-full min-w-0 bg-transparent text-[17px] text-white outline-none placeholder:text-[#b9bdc6] focus-visible:outline-none sm:text-[20px]"
          />
          <button type="submit" aria-disabled={answering || !input.trim()} className="btn-red max-sm:px-5">
            {answering ? "Answering" : "Ask"}
          </button>
        </form>

        <ul className="mt-5 flex flex-wrap gap-2">
          {QUESTIONS.map((question) => (
            <li key={question}>
              <button
                type="button"
                aria-disabled={answering}
                onClick={() => void ask(question)}
                className="min-h-[44px] rounded-full bg-white/70 px-5 py-2 text-left text-[16px] font-medium transition-colors duration-150 hover:bg-white"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>

        {turns.length > 1 && (
          <details className="mt-10 border-t border-line pt-5">
            <summary className="cursor-pointer py-1 text-[17px] font-semibold">Earlier questions ({turns.length - 1})</summary>
            <div className="mt-8 space-y-14">
              {turns
                .slice(0, -1)
                .reverse()
                .map((turn) => (
                  <Answer key={turn.id} turn={turn} />
                ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
