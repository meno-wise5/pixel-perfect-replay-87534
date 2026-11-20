import { afterEach, describe, expect, it, vi } from "vitest";
import { countBySymptom, validateEntry, type EntryInput } from "./symptoms";

// Exercise the real validators and handlers without bypassing production auth.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (input: unknown): unknown => input;
    const builder = {
      middleware: () => builder,
      inputValidator: (validator: typeof validate) => { validate = validator; return builder; },
      handler: (handler: (args: { data: unknown; context: unknown }) => unknown) =>
        (args: { data?: unknown; context: unknown }) => handler({ data: validate(args.data), context: args.context }),
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));

import { createSymptomEntry } from "./data.functions";
import { sendEntryToN8n } from "./n8n.functions";

const additions = ["Fatigue", "Sleep disturbances", "Brain fog and concentration", "Weight and appetite", "Genitourinary issues"] as const;
afterEach(() => vi.unstubAllGlobals());

describe("additional symptoms use the existing save and delivery handlers", () => {
  it.each([...additions, "Hot flashes"] as const)("validates, saves, counts and sends %s", async (symptom) => {
    const input: EntryInput = { date: "2026-11-14", symptom, severity: 7, context: symptom === "Hot flashes" ? "Exploring postmenopause" : "Not sure", durationMinutes: 20, notes: "Test entry" };
    expect(validateEntry(input)).toEqual({});
    const insert = vi.fn((row) => ({ select: () => ({ single: async () => ({
      data: { ...row, id: "saved-id", created_at: "2026-11-14T09:36:00Z", updated_at: "2026-11-14T09:36:00Z" }, error: null,
    }) }) }));
    const context = { userId: "authenticated-user", supabase: {
      from: vi.fn(() => ({ insert })),
      auth: { getUser: async () => ({ data: { user: { email: "test@example.test" } }, error: null }) },
    } };
    // This mock builder exposes context explicitly only in the unit test.
    const saved = await (createSymptomEntry as unknown as (args: unknown) => Promise<import("./symptoms").SymptomEntry>)({ data: input, context });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "authenticated-user", symptom, severity: 7, delivery_status: "sending" }));
    expect(saved).toMatchObject({ symptom, severity: 7, durationMinutes: 20, notes: "Test entry" });
    expect(countBySymptom([saved]).find((item) => item.symptom === symptom)?.count).toBe(1);

    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ matched: false, summary: "" }), { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    const result = await (sendEntryToN8n as unknown as (args: unknown) => Promise<unknown>)({ data: input, context });
    expect(result).toEqual({ ok: true, findings: { matched: false, summary: "" } });
    expect(fetch).toHaveBeenCalledWith("https://visionnex.app.n8n.cloud/webhook/lovable", expect.objectContaining({ method: "POST" }));
    const request = fetch.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual({ event: "symptom.saved", record: { ...input, email: "test@example.test" } });
  });
});