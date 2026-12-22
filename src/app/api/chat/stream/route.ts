import { NextRequest } from "next/server";
import { backendUrl, clientIpHeaders } from "@/lib/backend";
import { cleanHistory, MAX_MESSAGE_CHARS } from "@/lib/chatHistory";

export const maxDuration = 60;

const STREAM_TIMEOUT_MS = 55_000;

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return jsonError("Message cannot be empty.", 400);
  if (message.length > MAX_MESSAGE_CHARS) return jsonError("Message is too long.", 400);

  try {
    const backend = await fetch(backendUrl("/api/chat/stream"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream", ...clientIpHeaders(req) },
      body: JSON.stringify({ message, history: cleanHistory(body?.history) }),
      cache: "no-store",
      signal: AbortSignal.timeout(STREAM_TIMEOUT_MS),
    });

    if (!backend.ok || !backend.body) {
      return jsonError("Stream unavailable.", backend.status || 502);
    }

    return new Response(backend.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return jsonError("Backend stream unreachable.", 502);
  }
}
