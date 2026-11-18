import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (handler: (args: unknown) => unknown) => (args: unknown) => handler(args) };
  return builder;
} }));
const auth = { header: "Bearer header.payload.signature" as string | null };
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => ({ headers: new Headers(auth.header ? { authorization: auth.header } : {}) }) }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { requestNutritionPlan } from "./nutrition-plan.functions";
import { nextRequestId } from "./plan-request";

const REQUEST_ID = "6f1c2a9e-1b2c-4d3e-8f9a-0b1c2d3e4f5a";
const call = async (fn: unknown, args: unknown) => (fn as (args: unknown) => Promise<unknown>)(args);
const withPreference = (data: unknown) => ({ from: vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data, error: null }) }) }) })) });
const run = (supabase: unknown) => call(requestNutritionPlan, { data: { request_id: REQUEST_ID }, context: { userId: "owner", supabase } });
const reply = (status: number, body: unknown) => vi.fn(async (_u: string, _i: RequestInit) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) }));

afterEach(() => { vi.unstubAllGlobals(); auth.header = "Bearer header.payload.signature"; });

describe("nutrition plan requests", () => {
  it("stops before n8n when the access token is missing", async () => {
    auth.header = null;
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await run(withPreference({ id: "p" }))).toMatchObject({ ok: false, error_code: "missing_token" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("sends users to the questionnaire before any n8n call when no preferences are saved", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await run(withPreference(null))).toMatchObject({ ok: false, error_code: "preferences_not_found" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("posts only user_id and request_id with the user's own bearer token", async () => {
    const post = reply(200, { request_id: REQUEST_ID, plan_id: "plan-9", duplicate: false, review_status: "Pending", meal_plan: [{ day: 1, breakfast: "Idli", mid_morning_snack: "Guava", lunch: "Dal rice", evening_snack: "Needs dietitian review", dinner: "Roti" }], review_note: "Reviewed soon", disclaimer: "Not medical advice" });
    vi.stubGlobal("fetch", post);
    const result = await run(withPreference({ id: "p" }));
    const [url, init] = post.mock.calls[0] ?? [];
    expect(url).toBe("https://visionnex.app.n8n.cloud/webhook/menowise-nutrition-planner");
    const h = new Headers(init?.headers);
    expect(h.get("authorization")).toBe("Bearer header.payload.signature");
    expect(h.get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({ user_id: "owner", request_id: REQUEST_ID });
    expect(result).toMatchObject({ ok: true, plan_id: "plan-9", duplicate: false, review_status: "Pending", review_note: "Reviewed soon", disclaimer: "Not medical advice" });
    expect((result as { rows: unknown[] }).rows[0]).toEqual({ day: "1", breakfast: "Idli", mid_morning_snack: "Guava", lunch: "Dal rice", evening_snack: "Needs dietitian review", dinner: "Roti" });
  });
  it("passes n8n error codes and messages through", async () => {
    vi.stubGlobal("fetch", reply(403, { status: "error", error_code: "token_rejected", message: "Token rejected", upstream_status: 403 }));
    expect(await run(withPreference({ id: "p" }))).toEqual({ ok: false, error_code: "token_rejected", message: "Token rejected" });
  });
  it("reports a timeout without claiming success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("timed out", "TimeoutError"); }));
    expect(await run(withPreference({ id: "p" }))).toMatchObject({ ok: false, error_code: "timeout" });
  });
});

describe("request ids", () => {
  it("makes a fresh uuid for a new press and keeps it for a retry", () => {
    const first = nextRequestId(null, false);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(nextRequestId(first, true)).toBe(first);
    expect(nextRequestId(first, false)).not.toBe(first);
  });
});
