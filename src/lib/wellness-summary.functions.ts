import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { neutralizeSummary } from "./neutral";

export const WELLNESS_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook-test/menowise-wellness-summary";

export type WellnessResult = { ok: true; summary: string } | { ok: false; message: string };

function pickSummary(body: unknown): string {
  const b = Array.isArray(body) ? body[0] : body;
  if (typeof b === "string") return b;
  if (!b || typeof b !== "object") return "";
  const o = b as Record<string, unknown>;
  for (const k of ["wellness_summary", "summary", "output", "text", "answer", "wellness_content"]) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) return v;
    if (v && typeof v === "object") return Object.entries(v).map(([a, x]) => `${a.replaceAll("_", " ")}: ${typeof x === "string" ? x : JSON.stringify(x)}`).join("\n\n");
  }
  return "";
}

export const requestWellnessSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ request_id: z.string().uuid(), ai_consent: z.literal(true) }).parse(input))
  .handler(async ({ data, context }): Promise<WellnessResult> => {
    const header = getRequest()?.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return { ok: false, message: "Please sign in again." };
    try {
      const res = await fetch(WELLNESS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(90_000),
        body: JSON.stringify({ event: "wellness_summary.requested", user_id: context.userId, request_id: data.request_id, ai_consent: true }),
      });
      const text = await res.text();
      if (!res.ok) {
        console.error(`Wellness summary failed [${res.status}]: ${text}`);
        return { ok: false, message: res.status === 404 ? "The summary service isn't listening right now. Please try again shortly." : "We couldn't prepare your summary. Please try again." };
      }
      let body: unknown = text;
      try { body = JSON.parse(text); } catch { /* plain text */ }
      const summary = pickSummary(body).trim();
      if (!summary) return { ok: false, message: "No summary came back. Please try again." };
      return { ok: true, summary: neutralizeSummary(summary) };
    } catch (e) {
      console.error("Wellness summary request did not complete:", e);
      return { ok: false, message: "Preparing your summary took too long. Please try again." };
    }
  });
