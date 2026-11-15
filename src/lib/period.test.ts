import { describe, expect, it } from "vitest";
import { cycleSummary, findOverlaps, periodInputSchema, periodRangeInputSchema, rangeDays, type PeriodEntry } from "./period";
const entry = (date: string, flow: PeriodEntry["flow"] = "Medium", periodStart = false): PeriodEntry => ({ id: date, date, flow, periodStart, pain: "None", symptoms: [], notes: "" });

describe("period logging and cycle calculations", () => {
  it.each(["Spotting", "Light", "Medium", "Heavy"] as const)("accepts %s flow", (flow) => {
    expect(periodInputSchema.safeParse(entry("2026-01-01", flow)).success).toBe(true);
  });
  it.each(["None", "Mild", "Moderate", "Severe"] as const)("accepts %s pain", (pain) => {
    expect(periodInputSchema.safeParse({ ...entry("2026-01-01"), pain }).success).toBe(true);
  });
  it.each(["Bloating", "Headache", "Tiredness", "Breast tenderness", "Backache", "Mood dips", "Nausea", "Trouble sleeping"])("accepts %s and daily notes", (symptom) => {
    const result = periodInputSchema.parse({ ...entry("2026-01-01"), symptoms: [symptom], notes: "Felt tired after lunch" });
    expect(result.symptoms).toEqual([symptom]);
    expect(result.notes).toBe("Felt tired after lunch");
  });
  it("counts consecutive flow days as duration and start-to-start days as cycle length", () => {
    const result = cycleSummary([entry("2026-01-01"), entry("2026-01-02", "Light"), entry("2026-01-03", "Spotting"), entry("2026-01-29")], "2026-01-30");
    expect(result.periods[0]).toEqual({ start: "2026-01-01", end: "2026-01-03", duration: 3, cycleLength: 28 });
    expect(result.currentDay).toBe(2);
  });
  it("uses an observed range instead of assuming a regular cycle", () => {
    const result = cycleSummary([entry("2026-01-01"), entry("2026-01-26"), entry("2026-03-02")], "2026-03-03");
    expect(result.average).toBe(30);
    expect(result.estimated).toEqual({ start: "2026-03-27", end: "2026-04-06", duration: 1 });
  });
  it("does not invent estimates from insufficient records", () => {
    expect(cycleSummary([]).estimated).toBeNull();
    expect(cycleSummary([entry("2026-01-01"), entry("2026-02-01")]).estimated).toBeNull();
  });
  it("ignores isolated spotting unless explicitly marked as a period start", () => {
    expect(cycleSummary([entry("2026-01-01", "Spotting")]).periods).toHaveLength(0);
    expect(cycleSummary([entry("2026-01-01", "Spotting", true)]).periods[0]?.start).toBe("2026-01-01");
  });
  it("splits on an explicit new start or missing day, including long irregular gaps", () => {
    const result = cycleSummary([entry("2026-01-01"), entry("2026-01-02", "Medium", true), entry("2026-06-01")]);
    expect(result.periods.map((period) => period.duration)).toEqual([1, 1, 1]);
    expect(result.periods[1]?.cycleLength).toBe(150);
  });
  it("recalculates after an edit or deletion", () => {
    const initial = [entry("2026-01-01"), entry("2026-01-02"), entry("2026-02-01")];
    expect(cycleSummary(initial).periods[0]?.duration).toBe(2);
    expect(cycleSummary(initial.map((row) => row.date === "2026-01-02" ? { ...row, flow: "None" } : row)).periods[0]?.duration).toBe(1);
    expect(cycleSummary(initial.filter((row) => row.date !== "2026-02-01")).average).toBeNull();
  });
  it("rejects impossible dates and future logging", () => {
    expect(periodInputSchema.safeParse(entry("2026-02-30")).success).toBe(false);
    expect(periodInputSchema.safeParse(entry("2099-01-01")).success).toBe(false);
  });
});

describe("period range picking", () => {
  it("lists every day from start to last date inclusive, across months", () => {
    expect(rangeDays("2026-01-28", "2026-02-02")).toEqual(["2026-01-28", "2026-01-29", "2026-01-30", "2026-01-31", "2026-02-01", "2026-02-02"]);
  });
  it("accepts a single-day period and rejects a last date before the start", () => {
    expect(periodRangeInputSchema.safeParse({ start: "2026-01-05", end: "2026-01-05" }).success).toBe(true);
    expect(periodRangeInputSchema.safeParse({ start: "2026-01-05", end: "2026-01-04" }).success).toBe(false);
  });
  it("rejects future and impossible range dates", () => {
    expect(periodRangeInputSchema.safeParse({ start: "2099-01-01", end: "2099-01-03" }).success).toBe(false);
    expect(periodRangeInputSchema.safeParse({ start: "2026-02-30", end: "2026-03-02" }).success).toBe(false);
  });
  it("flags saved flow days that clash with the chosen range, ignoring note-only days", () => {
    const entries = [entry("2026-01-02"), { ...entry("2026-01-03", "None"), notes: "Felt tired" }];
    expect(findOverlaps(entries, rangeDays("2026-01-01", "2026-01-04")).map((item) => item.date)).toEqual(["2026-01-02"]);
    expect(findOverlaps(entries, rangeDays("2026-02-01", "2026-02-03"))).toEqual([]);
  });
});