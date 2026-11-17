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
const user = { auth: { getUser: async () => ({ data: { user: { email: "divya@example.com" } }, error: null }) } };
const withPreference = (data: unknown) => ({ ...user, from: vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data, error: null }) }) }) })) });
const run = (supabase: unknown) => call(requestNutritionPlan, { data: { request_id: REQUEST_ID }, context: { userId: "owner", supabase } });

afterEach(() => { vi.unstubAllGlobals(); auth.header = "Bearer header.payload.signature"; });

describe("nutrition plan requests", () => {
  it("stops before n8n when the access token is missing", async () => {
    auth.header = null;
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await run(withPreference({ id: "pref-1", updated_at: "x" }))).toEqual({ ok: false, reason: "auth" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("stops before n8n when the session has expired", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    const expired = { ...withPreference({ id: "pref-1", updated_at: "x" }), auth: { getUser: async () => ({ data: { user: null }, error: new Error("jwt expired") }) } };
    expect(await run(expired)).toEqual({ ok: false, reason: "auth" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("refuses before any n8n call when no preferences are saved", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    await expect(run(withPreference(null))).rejects.toThrow("Save your food preferences first");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("forwards the user's bearer token and the request_id to the nutrition production webhook", async () => {
    const post = vi.fn(async (_url: string, _init: RequestInit) => ({ ok: true, status: 200 }));
    vi.stubGlobal("fetch", post);
    expect(await run(withPreference({ id: "pref-1", updated_at: "2026-11-17T10:00:00.000Z" }))).toEqual({ ok: true });
    const [url, init] = post.mock.calls[0] ?? [];
    expect(url).toBe("https://visionnex.app.n8n.cloud/webhook/menowise-nutrition-planner");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer header.payload.signature");
    expect(JSON.parse(String(init?.body))).toEqual({
      request_type: "nutrition_plan", event: "nutrition.plan.requested", request_id: REQUEST_ID,
      record: { user_id: "owner", email: "divya@example.com", preference_id: "pref-1", preferences_updated_at: "2026-11-17T10:00:00.000Z" },
    });
  });
  it("treats a duplicate (409) as already in progress and a 401 as a sign-in problem", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 409 })));
    expect(await run(withPreference({ id: "p", updated_at: "x" }))).toEqual({ ok: true, duplicate: true });
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 401 })));
    expect(await run(withPreference({ id: "p", updated_at: "x" }))).toEqual({ ok: false, reason: "auth", status: 401 });
  });
  it("reports workflow errors and timeouts without claiming success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500, text: async () => "down" })));
    expect(await run(withPreference({ id: "p", updated_at: "x" }))).toEqual({ ok: false, reason: "workflow", status: 500 });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("timed out", "TimeoutError"); }));
    expect(await run(withPreference({ id: "p", updated_at: "x" }))).toEqual({ ok: false, reason: "timeout" });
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
