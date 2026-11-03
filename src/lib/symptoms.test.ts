import { describe, expect, it } from "vitest";
import { filterByDays, isValidEmail, neutralSummaries, validateEntry, type SymptomEntry } from "./symptoms";

const base = { date: "2026-11-01", symptom: "Hot flashes" as const, context: "Not sure" as const };

describe("symptom rules", () => {
  it("rejects severity above 10", () => expect(validateEntry({ ...base, severity: 11 })["severity"]).toBeTruthy());
  it("rejects severity below 0", () => expect(validateEntry({ ...base, severity: -1 })["severity"]).toBeTruthy());
  it("accepts severity 0 and 10", () => {
    expect(validateEntry({ ...base, severity: 0 })).toEqual({});
    expect(validateEntry({ ...base, severity: 10 })).toEqual({});
  });
  it("requires a symptom", () => expect(validateEntry({ ...base, symptom: undefined, severity: 3 })["symptom"]).toBeTruthy());
  it("validates email", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    expect(isValidEmail("nope")).toBe(false);
  });
  it("uses neutral wording", () => {
    const e = (id: string): SymptomEntry => ({ ...base, id, symptom: "Joint and muscular pain", severity: 3, createdAt: "" });
    expect(neutralSummaries([e("1"), e("2"), e("3"), e("4")])).toEqual([
      "You recorded joint and muscular pain on four occasions during this period.",
    ]);
  });
  it("filters past 7 days inclusive", () => {
    const now = new Date(2026, 10, 10);
    const mk = (date: string) => ({ ...base, date, id: date, severity: 1, createdAt: "" });
    expect(filterByDays([mk("2026-11-04"), mk("2026-11-03"), mk("2026-11-10")], 7, now).map((x) => x.date)).toEqual([
      "2026-11-04",
      "2026-11-10",
    ]);
  });
});
