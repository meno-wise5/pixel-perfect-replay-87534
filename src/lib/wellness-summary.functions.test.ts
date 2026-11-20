import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (fn: unknown) => fn }; return builder;
} }));
const { status } = vi.hoisted(() => ({ status: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => ({ headers: new Headers({ authorization: "Bearer test-session" }) }), setResponseStatus: status }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { WELLNESS_WEBHOOK_URL, requestWellnessSummary, saveWellnessConsent, listWellnessRecords } from "./wellness-summary.functions";
import { WELLNESS_CONSENT_VERSION } from "./wellness-content";
const requestId = "11111111-1111-4111-8111-111111111111";
const call = (fn: unknown, args: unknown) => (fn as (args: unknown) => Promise<unknown>)(args);
function fixture(granted = true, saved = true, failConsentSave = false) {
  const tables: string[] = []; const filters: unknown[][] = []; const upsert = vi.fn();
  let lookups = 0;
  const row = { id: "summary-id", wellness_content: { summary: "Saved overview.\n\nGeneral wellbeing observations." }, evaluation: { reviewed: true }, created_at: "2026-11-20T00:00:00Z" };
  const consent = { granted, consent_version: WELLNESS_CONSENT_VERSION, consent_timestamp: "2026-11-20T00:00:00Z" };
  const from = (table: string) => {
    tables.push(table);
    const chain = {
      select: () => chain, eq: (key: string, value: unknown) => { filters.push([table, key, value]); return chain; },
      upsert: (value: unknown, options: unknown) => { upsert(value, options); return chain; },
      single: async () => ({ data: failConsentSave ? null : consent, error: failConsentSave ? {} : null }),
      maybeSingle: async () => ({ data: table === "wellness_ai_consents" ? consent : ++lookups > 1 && saved ? row : null, error: null }),
      limit: async () => ({ data: [{ id: "report-id" }], error: null }),
      order: async () => ({ data: [row], error: null }),
    }; return chain;
  };
  return { context: { userId: "verified-owner", supabase: { from } }, tables, filters, upsert, consent };
}
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe("Wellness Summary consent and delivery", () => {
  it("keeps the supplied test webhook", () => expect(WELLNESS_WEBHOOK_URL).toBe("https://visionnex.app.n8n.cloud/webhook-test/menowise-wellness-summary"));
  it("returns 403 consent_required before accessing records or calling n8n when consent is withdrawn", async () => {
    const f = fixture(false); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect(await call(requestWellnessSummary, { data: { request_id: requestId, ai_consent: true }, context: f.context })).toMatchObject({ ok: false, code: "consent_required" });
    expect(status).toHaveBeenCalledWith(403); expect(fetcher).not.toHaveBeenCalled(); expect(f.tables).toEqual(["wellness_ai_consents"]);
  });
  it("saves consent and its version for the authenticated owner, not a supplied ID", async () => {
    const f = fixture(); await call(saveWellnessConsent, { data: { granted: true, user_id: "attacker" }, context: f.context });
    expect(f.upsert).toHaveBeenCalledWith({ user_id: "verified-owner", granted: true, consent_version: WELLNESS_CONSENT_VERSION }, { onConflict: "user_id" });
  });
  it("persists consent withdrawal", async () => {
    const f = fixture(false); await call(saveWellnessConsent, { data: { granted: false }, context: f.context });
    expect(f.upsert).toHaveBeenCalledWith(expect.objectContaining({ granted: false }), expect.anything());
  });
  it("does not confirm consent when storage fails", async () => {
    const f = fixture(true, true, true); await expect(call(saveWellnessConsent, { data: { granted: true }, context: f.context })).rejects.toThrow("could not be saved");
  });
  it("sends only the verified identity, consent and request metadata without doctor inputs, then reads the saved evaluated row", async () => {
    const f = fixture(); const fetcher = vi.fn(async () => new Response(JSON.stringify({ summary: "Unconfirmed reply must not be used." }), { status: 200 })); vi.stubGlobal("fetch", fetcher);
    expect(await call(requestWellnessSummary, { data: { request_id: requestId, ai_consent: true }, context: f.context })).toMatchObject({ ok: true, id: "summary-id", content: { summary: "Saved overview.\n\nGeneral wellbeing observations." } });
    const options = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    const payload = JSON.parse(String(options[1].body)) as Record<string, unknown>;
    expect(payload['request_id']).toBe(requestId); expect(payload['user_id']).toBe("verified-owner");
    expect(payload['ai_consent']).toBe(true);
    expect(payload['consent_table']).toBe("wellness_ai_consents");
    expect(payload['consent_version']).toBe("2026-11-20.v1");
    expect(payload['consent_timestamp']).toBe("2026-11-20T00:00:00Z");
    expect(options[1].headers).toMatchObject({ Authorization: "Bearer test-session" });
    expect(payload['input_tables']).toEqual(["symptom_entries", "daily_checkins", "period_entries", "quest_completions", "profiles", "health_reports"]);
    expect(payload).not.toHaveProperty("doctor_summary_id"); expect(f.tables).not.toContain("doctor_visit_summaries");
    expect(f.filters).toContainEqual(["wellness_summaries", "request_id", requestId]);
    expect(f.filters).toContainEqual(["wellness_summaries", "user_id", "verified-owner"]);
  });
  it("does not show success for an unsaved webhook reply", async () => {
    const f = fixture(true, false); vi.stubGlobal("fetch", vi.fn(async () => new Response('{"summary":"Not saved"}')));
    expect(await call(requestWellnessSummary, { data: { request_id: requestId, ai_consent: true }, context: f.context })).toMatchObject({ ok: false, code: "save_failed" });
  });
  it("rejects an old consent version even when the stored boolean is true", async () => {
    const f = fixture(); f.consent.consent_version = "2026-11-19.v1";
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect(await call(requestWellnessSummary, { data: { request_id: requestId, ai_consent: true }, context: f.context })).toMatchObject({ ok: false, code: "consent_required" });
    expect(fetcher).not.toHaveBeenCalled();
    expect(f.tables).toEqual(["wellness_ai_consents"]);
  });
  it("rechecks stored consent on retry and blocks a withdrawal despite stale client consent", async () => {
    const f = fixture(); const fetcher = vi.fn(async () => new Response('{}'));
    vi.stubGlobal("fetch", fetcher);
    const args = { data: { request_id: requestId, ai_consent: true }, context: f.context };
    expect(await call(requestWellnessSummary, args)).toMatchObject({ ok: true });
    f.consent.granted = false;
    expect(await call(requestWellnessSummary, args)).toMatchObject({ ok: false, code: "consent_required" });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(f.filters.filter(([table]) => table === "wellness_ai_consents")).toEqual([
      ["wellness_ai_consents", "user_id", "verified-owner"],
      ["wellness_ai_consents", "user_id", "verified-owner"],
    ]);
  });
  it("loads newest-first owner summaries without fetching doctor records", async () => {
    const f = fixture(); await call(listWellnessRecords, { context: f.context });
    expect(f.tables).toEqual(["wellness_ai_consents", "wellness_summaries"]); expect(f.filters).toContainEqual(["wellness_summaries", "user_id", "verified-owner"]);
  });
});
