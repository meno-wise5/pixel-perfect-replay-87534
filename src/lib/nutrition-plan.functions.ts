import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Same main n8n webhook the symptom flow uses. The nutrition request is told apart
// by request_type = "nutrition_plan", so the existing symptom branch is unchanged.
const N8N_WEBHOOK_URL = "https://visionnex.app.n8n.cloud/webhook/lovable";

export const requestNutritionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: preference, error } = await context.supabase
      .from("nutrition_preferences").select("id, updated_at").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Your food preferences could not be checked. Please try again.");
    if (!preference) throw new Error("Save your food preferences first, then generate a plan.");
    const { data: userData, error: userError } = await context.supabase.auth.getUser();
    if (userError || !userData.user) throw new Error("Unauthorized");
    const res = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        request_type: "nutrition_plan",
        event: "nutrition.plan.requested",
        record: {
          user_id: context.userId,
          email: userData.user.email,
          preference_id: preference.id,
          preferences_updated_at: preference.updated_at,
        },
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`n8n nutrition request failed [${res.status}]: ${body}`);
      return { ok: false as const, status: res.status };
    }
    return { ok: true as const };
  });
