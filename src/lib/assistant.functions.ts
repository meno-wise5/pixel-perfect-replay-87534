import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { neutralizeSummary } from "./neutral";

// Curated answer-library workflow (published n8n production webhook).
export const ASSISTANT_WEBHOOK_URL =
  "https://visionnex.app.n8n.cloud/webhook/menowise-answer-library";

const KEYS = ["answer", "output", "response", "text", "reply", "summary", "message"];

// Curated library entries sometimes end with their own bookkeeping markers,
// e.g. "[MEN-SW-004; MEN-SW-024]", "Source IDs: MEN-SW-012" or "Sources: MEN-SW-013".
// Those are not useful to a reader, so they are removed before display.
// The ID pattern needs a digit run at the end so ordinary terms like "CBT-I"
// are never touched.
const ID_TOKEN = /\b[A-Z]{2,}(?:-[A-Z0-9]+)*-\d{1,4}\b/;
const LABELLED_LINE =
  /^([ \t]*)(?:Sources?|References?|Records?|Entries?|IDs?|Refs?)[ \t]*(?:IDs?)?[ \t]*[:#][ \t]*([^\n]*)$/gim;

export function stripIds(text: string): string {
  return text
    // A "Sources:"/"Source IDs:" line is dropped only when it carried IDs (or nothing).
    .replace(LABELLED_LINE, (m, _indent, rest: string) => (rest.trim() === "" || ID_TOKEN.test(rest) ? "" : m))
    .replace(/\[[^\]]*\b[A-Z]{2,}(?:-[A-Z0-9]+)*-\d{1,4}\b[^\]]*\]/g, "")
    .replace(new RegExp(ID_TOKEN.source, "g"), "")
    .replace(/\b(?:ID|Ref|Record|Entry|No\.)\s*[:#]\s*\d+\b/gi, "")
    // Markdown markers from the library are not rendered here, so drop them.
    .replace(/\*\*|__|[*_`#]/g, "")
    .replace(/\[\s*\]|\(\s*\)/g, "")
    .replace(/([.!?])\s*[;,]\s*/g, "$1 ")
    .replace(/(?:\s*[;,]){2,}/g, ";")
    .replace(/[ \t]*[;,][ \t]*$/gm, "")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/([.!?])[.!?]+/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function pickAnswer(raw: unknown): string {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (typeof v === "string") return v.trim();
  if (v && typeof v === "object") {
    for (const k of KEYS) {
      const x = (v as Record<string, unknown>)[k];
      if (typeof x === "string" && x.trim()) return x.trim();
      if (x && typeof x === "object") { const n = pickAnswer(x); if (n) return n; }
    }
    const json = (v as Record<string, unknown>)["json"];
    if (json) return pickAnswer(json);
  }
  return "";
}

// Ask Meno is questions only: the workflow receives just the question text,
// never an event name, account ID or any other personal data.
export function buildAssistantPayload(question: string): string {
  return JSON.stringify({ question });
}

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ question: z.string().trim().min(1).max(1000) }).parse(d))
  .handler(async ({ data }) => {
    const res = await fetch(ASSISTANT_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: buildAssistantPayload(data.question),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`assistant webhook failed [${res.status}]: ${text}`);
      return { ok: false as const, status: res.status };
    }
    let raw: unknown = text;
    try { raw = JSON.parse(text); } catch { /* plain text reply */ }
    const answer = neutralizeSummary(stripIds(pickAnswer(raw)));
    return { ok: true as const, answer };
  });
