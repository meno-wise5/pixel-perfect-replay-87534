import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { neutralizeSummary } from "./neutral";

// Curated test-question answer library workflow (n8n test URL: needs "Listen for test event").
export const ASSISTANT_WEBHOOK_URL =
  "https://visionnex.app.n8n.cloud/webhook-test/a9c1f99a-3356-4435-a33c-b1d325d1314a";

const KEYS = ["answer", "output", "response", "text", "reply", "summary", "message"];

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

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ question: z.string().trim().min(1).max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    const res = await fetch(ASSISTANT_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "assistant.question", question: data.question, user_id: context.userId }),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`assistant webhook failed [${res.status}]: ${text}`);
      return { ok: false as const, status: res.status };
    }
    let raw: unknown = text;
    try { raw = JSON.parse(text); } catch { /* plain text reply */ }
    const answer = neutralizeSummary(pickAnswer(raw));
    return { ok: true as const, answer };
  });
