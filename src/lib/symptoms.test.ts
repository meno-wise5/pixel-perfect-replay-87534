import { describe, expect, it } from "vitest";
import { describeEntry, durationPhrase, filterByDays, isValidEmail, neutralSummaries, severityWord, validateEntry, type SymptomEntry } from "./symptoms";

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

describe("plain language entry summary", () => {
  const entry = (over: Partial<SymptomEntry>): SymptomEntry => ({
    ...base,
    id: "1",
    severity: 6,
    createdAt: "",
    ...over,
  });

  it("describes symptom, severity number and word, and duration", () => {
    const out = describeEntry(entry({ durationMinutes: 5, context: "Exploring perimenopause" }));
    expect(out).toContain("you logged hot flashes at severity 6 of 10 (moderate), lasting 5 minutes.");
    expect(out).toContain("You noted this while exploring perimenopause.");
    expect(out.startsWith("On ")).toBe(true);
  });

  it("omits duration when none was recorded", () => {
    expect(describeEntry(entry({}))).not.toMatch(/lasting/);
  });

  it("says the stage was unclear instead of inventing one", () => {
    expect(describeEntry(entry({ context: "Not sure" }))).toContain("You weren't sure which stage this fits.");
  });

  it("keeps neutral wording", () => {
    const out = describeEntry(entry({ symptom: "Joint and muscular pain", severity: 9, durationMinutes: 90 }));
    expect(out).toContain("lasting 1.5 hours");
    expect(out).toContain("(very strong)");
    expect(out).not.toMatch(/diagnos|prescrib|prognos|\bwill\b/i);
  });

  it("words the 0-10 severity scale", () => {
    expect([0, 3, 6, 8, 10].map(severityWord)).toEqual(["none", "mild", "moderate", "strong", "very strong"]);
  });

  it("phrases durations in minutes or hours", () => {
    expect([0, 1, 5, 60, 90].map(durationPhrase)).toEqual(["0 minutes", "1 minute", "5 minutes", "1 hour", "1.5 hours"]);
  });
});
