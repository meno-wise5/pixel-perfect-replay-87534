import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, handler: (handler: (args: unknown) => unknown) => (args: { context: unknown }) => handler({ context: args.context }) };
  return builder;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { requestNutritionPlan } from "./nutrition-plan.functions";

const call = async (fn: unknown, args: unknown) => (fn as (args: unknown) => Promise<unknown>)(args);
const session = { auth: { getUser: async () => ({ data: { user: { email: "divya@example.com" } }, error: null }) } };

describe("nutrition plan requests", () => {
  it("refuses before any n8n call when no preferences are saved", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const from = vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }));
    await expect(call(requestNutritionPlan, { context: { userId: "owner", supabase: { ...session, from } } })).rejects.toThrow("Save your food preferences first");
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  it("sends the session owner's saved preference record to n8n", async () => {
    const post = vi.fn(async (_url: string, _init: RequestInit) => ({ ok: true }));
    vi.stubGlobal("fetch", post);
    const from = vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: "pref-1", updated_at: "2026-11-17T10:00:00.000Z" }, error: null }) }) }) }));
    const result = await call(requestNutritionPlan, { context: { userId: "owner", supabase: { ...session, from } } });
    expect(result).toEqual({ ok: true });
    const [url, init] = post.mock.calls[0] ?? [];
    expect(url).toBe("https://visionnex.app.n8n.cloud/webhook/lovable");
    expect(JSON.parse(String(init?.body))).toEqual({
      request_type: "nutrition_plan",
      event: "nutrition.plan.requested",
      record: { user_id: "owner", email: "divya@example.com", preference_id: "pref-1", preferences_updated_at: "2026-11-17T10:00:00.000Z" },
    });
    vi.unstubAllGlobals();
  });
  it("does not report success when n8n rejects the request", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500, text: async () => "workflow down" })));
    const from = vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: "pref-1", updated_at: "x" }, error: null }) }) }) }));
    expect(await call(requestNutritionPlan, { context: { userId: "owner", supabase: { ...session, from } } })).toEqual({ ok: false, status: 500 });
    vi.unstubAllGlobals();
  });
});
