import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CONTEXT_TAGS, SYMPTOMS } from "./symptoms";
import { neutralizeSummary } from "./neutral";
import { toPlainFindings } from "./plain-findings";

// Production webhook: one symptom event per POST while the workflow is active.
const N8N_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook/lovable";

const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  symptom: z.enum(SYMPTOMS),
  severity: z.number().int().min(0).max(10),
  durationMinutes: z.number().min(0).optional(),
  notes: z.string().max(2000).optional(),
  context: z.enum(CONTEXT_TAGS),
});

export const sendEntryToN8n = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => entrySchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: userData, error: userError } = await context.supabase.auth.getUser();
    if (userError || !userData.user) throw new Error("Unauthorized");
    const record = { ...data, email: userData.user.email };
    const res = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "symptom.saved", record }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`n8n webhook failed [${res.status}]: ${body}`);
      return { ok: false as const, status: res.status };
    }
    let raw: unknown = null;
    try { raw = await res.json(); } catch { raw = null; }
    const body = (Array.isArray(raw) ? raw[0] : raw) as { matched?: unknown; summary?: unknown } | null;
    const matched = body?.matched === true || body?.matched === "true";
    const summary = typeof body?.summary === "string" ? neutralizeSummary(body.summary) : "";
    const isMatch = matched && summary.trim() !== "";
    const plain = isMatch ? await toPlainFindings(summary, data.symptom, data.notes) : summary;
    return { ok: true as const, findings: { matched: isMatch, summary: plain } };
  });
