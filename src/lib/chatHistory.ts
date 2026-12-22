import type { ChatTurn } from "@/types/portfolio";

export const MAX_MESSAGE_CHARS = 4000;
const MAX_TURN_CHARS = 2000;

/** The last few turns, trimmed, from whatever the browser sent. */
export function cleanHistory(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (turn): turn is ChatTurn =>
        (turn?.role === "user" || turn?.role === "assistant") && typeof turn?.content === "string"
    )
    .slice(-4)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, MAX_TURN_CHARS) }));
}
