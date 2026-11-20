import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseStatus } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { WELLNESS_CONSENT_VERSION, WELLNESS_INPUT_TABLES, wellnessError, wellnessSections } from "./wellness-content";

export const WELLNESS_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook-test/menowise-wellness-summary";

export type WellnessResult = { ok: true; id: string; content: Json; created_at: string } | { ok: false; code: string; message: string };

export const listWellnessRecords = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [consent, summaries] = await Promise.all([
    context.supabase.from("wellness_ai_consents").select("granted,consent_version,consent_timestamp").eq("user_id", context.userId).maybeSingle(),
    context.supabase.from("wellness_summaries").select("id,wellness_content,created_at,evaluation,request_id").eq("user_id", context.userId).order("created_at", { ascending: false }),
  ]);
  if (consent.error || summaries.error) throw new Error("Your consent and saved Wellness Summaries could not be loaded. Please try again.");
  return { consent: consent.data, summaries: summaries.data ?? [] };
});

export const saveWellnessConsent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ granted: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const saved = await context.supabase.from("wellness_ai_consents").upsert({ user_id: context.userId, granted: data.granted, consent_version: WELLNESS_CONSENT_VERSION }, { onConflict: "user_id" })
      .select("granted,consent_version,consent_timestamp").single();
    if (saved.error || !saved.data) throw new Error("Your consent change could not be saved. Please try again.");
    return saved.data;
  });

export const requestWellnessSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ request_id: z.string().uuid(), ai_consent: z.literal(true) }).parse(input))
  .handler(async ({ data, context }): Promise<WellnessResult> => {
    const failure = (code: string): WellnessResult => ({ ok: false, code, message: wellnessError(code) });
    const consent = await context.supabase.from("wellness_ai_consents").select("granted,consent_version,consent_timestamp").eq("user_id", context.userId).maybeSingle();
    if (consent.error || !consent.data?.granted || consent.data.consent_version !== WELLNESS_CONSENT_VERSION) {
      setResponseStatus(403);
      return failure("consent_required");
    }
    const header = getRequest()?.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return { ok: false, code: "unauthenticated", message: "Please sign in again." };
    try {
      const findSaved = () => context.supabase.from("wellness_summaries").select("id,wellness_content,created_at,evaluation").eq("user_id", context.userId).eq("request_id", data.request_id).maybeSingle();
      const existing = await findSaved();
      if (existing.error) return failure("save_failed");
      if (existing.data && existing.data.evaluation != null && wellnessSections(existing.data.wellness_content).length) {
        return { ok: true, id: existing.data.id, content: existing.data.wellness_content, created_at: existing.data.created_at };
      }
      const reports = await context.supabase.from("health_reports").select("id").eq("user_id", context.userId).limit(1);
      if (reports.error) return failure("report_unreadable");
      if (!reports.data?.length) return failure("no_uploaded_reports");
      const res = await fetch(WELLNESS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(240_000),
        body: JSON.stringify({ event: "wellness_summary.requested", user_id: context.userId, request_id: data.request_id, ai_consent: true, consent_version: consent.data.consent_version, consent_timestamp: consent.data.consent_timestamp, consent_table: "wellness_ai_consents", input_tables: WELLNESS_INPUT_TABLES }),
      });
      const text = await res.text();
      if (!res.ok) {
        // Do not log health information from provider response bodies.
        console.error(`Wellness summary failed [${res.status}]`);
        let code = "webhook_error";
        try { const error = JSON.parse(text) as { code?: string; error_code?: string; error?: string }; code = error.code ?? error.error_code ?? error.error ?? code; } catch { /* non-JSON error */ }
        if (code === "consent_required") setResponseStatus(403);
        return failure(code);
      }
      if (res.status === 202) return failure("processing");
      // A webhook answer alone is not proof that the summary was saved and evaluated.
      const saved = await findSaved();
      if (saved.error || !saved.data || saved.data.evaluation == null || !wellnessSections(saved.data.wellness_content).length) return failure("save_failed");
      return { ok: true, id: saved.data.id, content: saved.data.wellness_content, created_at: saved.data.created_at };
    } catch (e) {
      console.error("Wellness summary request did not complete:", e instanceof Error ? e.name : "unknown");
      return failure("webhook_error");
    }
  });
