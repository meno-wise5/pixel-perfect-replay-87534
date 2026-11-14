import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate = (input: unknown): unknown => input;
  const builder = { middleware: () => builder, inputValidator: (validator: typeof validate) => { validate = validator; return builder; }, handler: (handler: (args: unknown) => unknown) => (args: { data?: unknown; context: unknown }) => handler({ data: validate(args.data), context: args.context }) };
  return builder;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { savePeriodEntry, getPeriodEntries, deletePeriodEntry } from "./period.functions";
const call = (fn: unknown, args: unknown) => (fn as (args: unknown) => Promise<unknown>)(args);
const row = { id: "a021013f-4e2a-4c4e-9b75-1152eb5c809b", user_id: "owner", entry_date: "2026-01-01", flow: "Heavy", pain: "Severe", symptoms: ["Nausea"], notes: "Daily note", period_start: true };
describe("owner-scoped period persistence", () => {
  it("upserts one date for the authenticated owner, ignoring supplied user IDs", async () => {
    const upsert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: row, error: null }) }) }));
    const result = await call(savePeriodEntry, { data: { date: row.entry_date, flow: row.flow, pain: row.pain, symptoms: row.symptoms, notes: row.notes, periodStart: true, userId: "other" }, context: { userId: "owner", supabase: { from: () => ({ upsert }) } } });
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "owner", entry_date: "2026-01-01", flow: "Heavy" }), { onConflict: "user_id,entry_date" });
    expect(result).toMatchObject({ id: row.id, date: "2026-01-01", symptoms: ["Nausea"], notes: "Daily note" });
  });
  it("reads historical records through an owner filter", async () => {
    const eq = vi.fn(() => ({ order: () => ({ range: async () => ({ data: [row], error: null }) }) }));
    const result = await call(getPeriodEntries, { context: { userId: "owner", supabase: { from: () => ({ select: () => ({ eq }) }) } } });
    expect(eq).toHaveBeenCalledWith("user_id", "owner");
    expect(result).toEqual([expect.objectContaining({ id: row.id, date: row.entry_date })]);
  });
  it("deletes only the matching record and owner", async () => {
    const eqOwner = vi.fn(() => ({ select: async () => ({ data: [{ id: row.id }], error: null }) }));
    const eqId = vi.fn(() => ({ eq: eqOwner }));
    await call(deletePeriodEntry, { data: { id: row.id }, context: { userId: "owner", supabase: { from: () => ({ delete: () => ({ eq: eqId }) }) } } });
    expect(eqId).toHaveBeenCalledWith("id", row.id);
    expect(eqOwner).toHaveBeenCalledWith("user_id", "owner");
  });
});