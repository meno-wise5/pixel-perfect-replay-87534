import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseSummaryReply, type SummaryResponse } from "./doctor-summary";

const N8N_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook/menowise-doctor-visit-summary";
const TIMEOUT_MS = 60_000;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const requestDoctorSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ start_date: day, end_date: day }).refine(d => d.start_date <= d.end_date).parse(input))
  .handler(async ({ data, context }): Promise<SummaryResponse> => {
    const header = getRequest()?.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return { ok: false, httpStatus: 401, error_code: "missing_token", message: "Please sign in again." };
    let res: Response;
    try {
      res = await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        body: JSON.stringify({ start_date: data.start_date, end_date: data.end_date, user_id: context.userId }),
      });
    } catch (e) {
      console.error("Doctor summary request did not complete:", e);
      return { ok: false, httpStatus: 504, error_code: "timeout", message: "Preparing your summary took too long. Please try again." };
    }
    const text = await res.text();
    let body: unknown = null;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    if (!res.ok) console.error(`Doctor summary failed [${res.status}]: ${text}`);
    const result = parseSummaryReply(res.status, body);
    if (result.ok) {
      const saved = await context.supabase.from("doctor_visit_summaries").insert({ user_id: context.userId, start_date: result.start_date || data.start_date, end_date: result.end_date || data.end_date, summary: result.summary, module_status: result.module_status, generated_at: result.generated_at });
      return { ...result, saved: !saved.error };
    }
    return result;
  });
