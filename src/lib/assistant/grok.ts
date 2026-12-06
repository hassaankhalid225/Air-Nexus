import "server-only";

const XAI_URL = "https://api.x.ai/v1/chat/completions";
const DEFAULT_MODEL = "grok-4-fast-non-reasoning";
const TIMEOUT_MS = 20_000;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export const isGrokConfigured = () => Boolean(process.env.XAI_API_KEY);

/** Calls xAI's OpenAI-compatible chat endpoint. Throws on any failure so the caller can fall back. */
export async function askGrok(messages: ChatMessage[]): Promise<string> {
  const key = process.env.XAI_API_KEY;
  if (!key) throw new Error("XAI_API_KEY is not set");
  const response = await fetch(XAI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.XAI_MODEL ?? DEFAULT_MODEL,
      messages,
      temperature: 0.2,
      max_tokens: 600,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    // Status only: the body can echo request details and must not reach logs verbatim.
    throw new Error(`xAI responded ${response.status}`);
  }
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("xAI returned an empty answer");
  return text;
}
