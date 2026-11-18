import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parsePlanReply, type PlanResponse } from "./meal-plan";

// Dedicated nutrition production webhook; the symptom webhook remains unchanged.
const N8N_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook/menowise-nutrition-planner";
const N8N_TIMEOUT_MS = 95_000;

export const requestNutritionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ request_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<PlanResponse> => {
    // The middleware verified this bearer token; forward the user's own token so n8n can verify it too.
    const header = getRequest()?.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return { ok: false, error_code: "missing_token", message: "Please sign in again." };
    const { data: preference, error } = await context.supabase
      .from("nutrition_preferences").select("id").eq("user_id", context.userId).maybeSingle();
    if (error) return { ok: false, error_code: "preferences_check_failed", message: "Your food preferences could not be checked. Please try again." };
    if (!preference) return { ok: false, error_code: "preferences_not_found", message: "Save your food preferences first." };
    let res: Response;
    try {
      res = await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(N8N_TIMEOUT_MS),
        body: JSON.stringify({ user_id: context.userId, request_id: data.request_id }),
      });
    } catch (e) {
      console.error("n8n nutrition request did not complete:", e);
      return { ok: false, error_code: "timeout", message: "Creating your plan took too long. Please try again." };
    }
    const text = await res.text();
    let body: unknown = null;
    try { body = JSON.parse(text); } catch { /* not JSON */ }
    if (!res.ok) console.error(`n8n nutrition request failed [${res.status}]: ${text}`);
    return parsePlanReply(res.status, body);
  });
