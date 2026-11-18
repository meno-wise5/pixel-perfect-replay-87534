import { describe, expect, it } from "vitest";
import { basedOnLine, failAction, parseSummaryReply, validRange } from "./doctor-summary";

describe("doctor summary", () => {
  it("keeps the summary text exactly", () => {
    const r = parseSummaryReply(200, { status: "ok", summary: "Text. Not medical advice.", start_date: "2026-10-01", end_date: "2026-10-30", module_status: { "Symptom Log": { status: "ok", records: 12 } }, generated_at: "x" });
    expect(r.ok && r.summary).toBe("Text. Not medical advice.");
  });
  it("maps errors to actions", () => {
    const f = (s: number, c: string) => { const r = parseSummaryReply(s, { status: "error", error_code: c, message: "m" }); if (r.ok) throw 0; return failAction(r); };
    expect(f(401, "token_rejected")).toBe("refresh");
    expect(f(400, "invalid_period")).toBe("period");
    expect(f(403, "user_mismatch")).toBe("signout");
    expect(f(502, "upstream")).toBe("retry");
  });
  it("blocks start after end", () => { expect(validRange("2026-11-02", "2026-11-01")).toBe(false); expect(validRange("2026-11-01", "2026-11-01")).toBe(true); });
  it("lists only available modules", () => {
    expect(basedOnLine({ "Symptom Log": { status: "ok", records: 12 }, "Daily Check-in": { status: "ok", records: 30 }, "Period Tracker": { status: "ok", records: 2 }, "Wellness Quests": { status: "unavailable", records: 0 } }))
      .toBe("Based on 12 symptom logs, 30 check-ins, 2 period entries");
  });
});
