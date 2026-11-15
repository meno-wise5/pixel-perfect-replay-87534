import { z } from "zod";
import { addDays, differenceInCalendarDays, isValid, parseISO } from "date-fns";
import { toLocalDateKey } from "./symptoms";

export const FLOWS = ["None", "Spotting", "Light", "Medium", "Heavy"] as const;
export const PAINS = ["None", "Mild", "Moderate", "Severe"] as const;
export const PERIOD_SYMPTOMS = ["Bloating", "Headache", "Tiredness", "Breast tenderness", "Backache", "Mood dips", "Nausea", "Trouble sleeping"] as const;
export const periodInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) => isValid(parseISO(date)) && toLocalDateKey(parseISO(date)) === date, "Choose a valid date.").refine((date) => date <= toLocalDateKey(new Date()), "Records cannot be in the future."),
  flow: z.enum(FLOWS), pain: z.enum(PAINS), symptoms: z.array(z.enum(PERIOD_SYMPTOMS)),
  notes: z.string().max(2000), periodStart: z.boolean(),
}).refine((entry) => !entry.periodStart || entry.flow !== "None", { message: "Choose a flow for a period start.", path: ["periodStart"] });
export type PeriodInput = z.infer<typeof periodInputSchema>;
export type PeriodEntry = PeriodInput & { id: string };

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) => isValid(parseISO(date)) && toLocalDateKey(parseISO(date)) === date, "Choose a valid date.").refine((date) => date <= toLocalDateKey(new Date()), "Records cannot be in the future.");
/** A whole period picked as a start and last date. */
export const periodRangeInputSchema = z.object({ start: dateKey, end: dateKey }).refine((range) => range.start <= range.end, { message: "The last date must be on or after the start date.", path: ["end"] });
export type PeriodRangeInput = z.infer<typeof periodRangeInputSchema>;

/** Every calendar day from start to end, inclusive. */
export function rangeDays(start: string, end: string): string[] {
  const days: string[] = [];
  for (let day = parseISO(start); toLocalDateKey(day) <= end; day = addDays(day, 1)) days.push(toLocalDateKey(day));
  return days;
}

/** Saved flow records that would clash with the chosen days. */
export function findOverlaps(entries: PeriodEntry[], days: string[]): PeriodEntry[] {
  const chosen = new Set(days);
  return entries.filter((entry) => entry.flow !== "None" && chosen.has(entry.date));
}
export type RecordedPeriod = { start: string; end: string; duration: number; cycleLength: number | null };

/** Only consecutive recorded flow days form a period; spotting alone is not a period. */
export function cycleSummary(entries: PeriodEntry[], today = toLocalDateKey(new Date())) {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const periods: RecordedPeriod[] = [];
  let active: RecordedPeriod | undefined;
  for (const entry of sorted) {
    if (entry.flow === "None") { active = undefined; continue; }
    const consecutive = active && differenceInCalendarDays(parseISO(entry.date), parseISO(active.end)) === 1;
    if (!consecutive || entry.periodStart) active = undefined;
    if (!active) {
      if (entry.flow === "Spotting" && !entry.periodStart) continue;
      active = { start: entry.date, end: entry.date, duration: 1, cycleLength: null };
      periods.push(active);
    } else {
      active.end = entry.date;
      active.duration = differenceInCalendarDays(parseISO(entry.date), parseISO(active.start)) + 1;
    }
  }
  periods.forEach((period, index) => {
    const next = periods[index + 1];
    if (next) period.cycleLength = differenceInCalendarDays(parseISO(next.start), parseISO(period.start));
  });
  const lengths = periods.flatMap((period) => period.cycleLength === null ? [] : [period.cycleLength]).slice(-6);
  const latest = periods.at(-1);
  const average = lengths.length ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : null;
  const min = lengths.length ? Math.min(...lengths) : null;
  const max = lengths.length ? Math.max(...lengths) : null;
  const estimated = latest && lengths.length >= 2 && min !== null && max !== null ? {
    start: toLocalDateKey(addDays(parseISO(latest.start), min)),
    end: toLocalDateKey(addDays(parseISO(latest.start), max)),
    duration: Math.round(periods.slice(-6).reduce((sum, period) => sum + period.duration, 0) / Math.min(6, periods.length)),
  } : null;
  return { periods, average, min, max, latest, currentDay: latest ? differenceInCalendarDays(parseISO(today), parseISO(latest.start)) + 1 : null, estimated };
}