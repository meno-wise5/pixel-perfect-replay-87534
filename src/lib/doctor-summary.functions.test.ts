import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (handler: (args: unknown) => unknown) => (args: unknown) => handler(args) };
  return builder;
} }));
const auth = { header: "Bearer header.payload.signature" as string | null };
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => ({ headers: new Headers(auth.header ? { authorization: auth.header } : {}) }) }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { requestDoctorSummary } from "./doctor-summary.functions";

const call = (args: unknown) => (requestDoctorSummary as (a: unknown) => Promise<unknown>)(args);
const insert = vi.fn();
const saved = { row: { id: "sum-1", created_at: "2026-11-18T15:00:01Z" } as unknown };
const eqs: unknown[][] = [];
const q = { select: () => q, eq: (...a: unknown[]) => { eqs.push(a); return q; }, maybeSingle: async () => ({ data: saved.row, error: null }), insert };
const run = (userId = "owner") => call({ data: { start_date: "2026-10-01", end_date: "2026-10-31" }, context: { userId, supabase: { from: () => q } } });
const reply = (status: number, body: unknown) => vi.fn(async (_u: string, _i: RequestInit) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) }));

afterEach(() => { vi.unstubAllGlobals(); auth.header = "Bearer header.payload.signature"; });

describe("doctor summary requests", () => {
  it("stops before n8n when the access token is missing", async () => {
    auth.header = null;
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    expect(await run()).toMatchObject({ ok: false, error_code: "missing_token" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("posts the date range and user id to the n8n summary webhook with the user's own bearer token", async () => {
    const post = reply(200, { status: "ok", summary: "Text. Not medical advice.", start_date: "2026-10-01", end_date: "2026-10-31", module_status: { "Symptom Log": { status: "ok", records: 12 } }, generated_at: "2026-11-18T15:00:00Z", summary_id: "sum-1", created_at: "2026-11-18T15:00:01Z" });
    vi.stubGlobal("fetch", post);
    const result = await run();
    const [url, init] = post.mock.calls[0] ?? [];
    expect(url).toBe("https://visionnex.app.n8n.cloud/webhook/menowise-doctor-visit-summary");
    const h = new Headers(init?.headers);
    expect(h.get("authorization")).toBe("Bearer header.payload.signature");
    expect(h.get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init?.body))).toEqual({ start_date: "2026-10-01", end_date: "2026-10-31", user_id: "owner" });
    expect(result).toMatchObject({ ok: true, summary: "Text. Not medical advice." });
    expect(result).toMatchObject({ summary_id: "sum-1", created_at: "2026-11-18T15:00:01Z" });
    expect(insert).not.toHaveBeenCalled();
    expect(eqs).toContainEqual(["user_id", "owner"]);
  });
  it("reports save_failed from n8n without a summary", async () => {
    vi.stubGlobal("fetch", reply(500, { status: "save_failed", summary: "x" }));
    expect(await run()).toMatchObject({ ok: false, error_code: "save_failed" });
  });
  it("does not report success when the saved record cannot be read back", async () => {
    saved.row = null;
    vi.stubGlobal("fetch", reply(200, { status: "ok", summary: "Text.", summary_id: "sum-x", created_at: "2026-11-18T15:00:01Z" }));
    expect(await run()).toMatchObject({ ok: false, error_code: "save_failed" });
    saved.row = { id: "sum-1", created_at: "2026-11-18T15:00:01Z" };
  });
  it("passes n8n error codes and messages through", async () => {
    vi.stubGlobal("fetch", reply(403, { status: "error", error_code: "user_mismatch", message: "Account mismatch" }));
    expect(await run()).toEqual({ ok: false, httpStatus: 403, error_code: "user_mismatch", message: "Account mismatch" });
  });
  it("reports a timeout without claiming success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("timed out", "TimeoutError"); }));
    expect(await run()).toMatchObject({ ok: false, error_code: "timeout" });
  });
});
