import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Same main n8n webhook the symptom flow uses. The nutrition request is told apart
// by request_type = "nutrition_plan", so the existing symptom branch is unchanged.
const N8N_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook/lovable";
const N8N_TIMEOUT_MS = 20_000;

export type PlanRequestResult =
  | { ok: true; duplicate?: boolean }
  | { ok: false; reason: "auth" | "workflow" | "timeout"; status?: number };

export const requestNutritionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ request_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<PlanRequestResult> => {
    // The middleware already verified this bearer token; forward the same one so n8n can verify it itself.
    const header = getRequest()?.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return { ok: false, reason: "auth" };
    const { data: userData, error: userError } = await context.supabase.auth.getUser();
    if (userError || !userData.user) return { ok: false, reason: "auth" };
    const { data: preference, error } = await context.supabase
      .from("nutrition_preferences").select("id, updated_at").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Your food preferences could not be checked. Please try again.");
    if (!preference) throw new Error("Save your food preferences first, then generate a plan.");
    let res: Response;
    try {
      res = await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(N8N_TIMEOUT_MS),
        body: JSON.stringify({
          request_type: "nutrition_plan",
          event: "nutrition.plan.requested",
          request_id: data.request_id,
          record: {
            user_id: context.userId,
            email: userData.user.email,
            preference_id: preference.id,
            preferences_updated_at: preference.updated_at,
          },
        }),
      });
    } catch (e) {
      console.error("n8n nutrition request did not complete:", e);
      return { ok: false, reason: "timeout" };
    }
    if (res.status === 409) return { ok: true, duplicate: true };
    if (res.status === 401 || res.status === 403) return { ok: false, reason: "auth", status: res.status };
    if (!res.ok) {
      console.error(`n8n nutrition request failed [${res.status}]: ${await res.text()}`);
      return { ok: false, reason: "workflow", status: res.status };
    }
    return { ok: true };
  });
