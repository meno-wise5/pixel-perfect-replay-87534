import type { Delivery } from "./delivery";

export const SYMPTOMS = [
  "Hot flashes",
  "Night sweats",
  "Menstrual changes",
  "Mood changes",
  "Joint and muscular pain",
  "Fatigue",
  "Sleep disturbances",
  "Brain fog and concentration",
  "Weight and appetite",
  "Genitourinary issues",
] as const;
export type Symptom = (typeof SYMPTOMS)[number];

export const CONTEXT_TAGS = ["Exploring perimenopause", "Exploring menopause", "Exploring postmenopause", "Not sure"] as const;
export type ContextTag = (typeof CONTEXT_TAGS)[number];

export interface SymptomEntry {
  id: string;
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  symptom: Symptom;
  severity: number;
  durationMinutes?: number | undefined;
  notes?: string | undefined;
  context: ContextTag;
  /** ISO timestamp (UTC) */
  createdAt: string;
  sample?: boolean | undefined;
  delivery?: Delivery | undefined;
}

export type EntryErrors = Partial<Record<"date" | "symptom" | "context" | "severity" | "durationMinutes", string>>;
export type EntryInput = Omit<SymptomEntry, "id" | "createdAt" | "sample" | "delivery">;

export function toLocalDateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function validateEntry(input: { [K in keyof EntryInput]?: EntryInput[K] | undefined }): EntryErrors {
  const errors: EntryErrors = {};
  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) errors.date = "Please choose a date.";
  if (!input.symptom || !SYMPTOMS.includes(input.symptom)) errors.symptom = "Please select a symptom.";
  if (!input.context || !CONTEXT_TAGS.includes(input.context)) errors.context = "Please choose a context.";
  const s = input.severity;
  if (s === undefined || s === null || Number.isNaN(s)) errors.severity = "Please set a severity.";
  else if (!Number.isInteger(s) || s < 0 || s > 10) errors.severity = "Severity must be a whole number from 0 to 10.";
  const dm = input.durationMinutes;
  if (dm !== undefined && (Number.isNaN(dm) || dm < 0)) errors.durationMinutes = "Duration must be zero or more minutes.";
  return errors;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/** Entries within the last `days` days including today, relative to `now`. */
export function filterByDays(entries: SymptomEntry[], days: number, now = new Date()): SymptomEntry[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  const startKey = toLocalDateKey(start);
  const endKey = toLocalDateKey(now);
  return entries.filter((e) => e.date >= startKey && e.date <= endKey);
}

export function countBySymptom(entries: SymptomEntry[]) {
  return SYMPTOMS.map((symptom) => ({ symptom, count: entries.filter((e) => e.symptom === symptom).length }));
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export function occasionPhrase(n: number) {
  const w = n <= 10 ? WORDS[n] : String(n);
  return n === 1 ? "on one occasion" : `on ${w} occasions`;
}

export function neutralSummaries(entries: SymptomEntry[]): string[] {
  return countBySymptom(entries)
    .filter((c) => c.count > 0)
    .map((c) => `You recorded ${c.symptom.toLowerCase()} ${occasionPhrase(c.count)} during this period.`);
}

/** Plain-language word for the existing 0-10 severity number. */
export function severityWord(severity: number): string {
  if (severity <= 0) return "none";
  if (severity <= 3) return "mild";
  if (severity <= 6) return "moderate";
  if (severity <= 8) return "strong";
  return "very strong";
}

/** "5 minutes" / "1 hour" / "1.5 hours" for a recorded minute count. */
export function durationPhrase(minutes: number): string {
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.round((minutes / 60) * 10) / 10;
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

/** One or two plain sentences describing a single saved symptom entry. */
export function describeEntry(entry: SymptomEntry): string {
  const bits = [`On ${formatDate(entry.date)}, you logged ${entry.symptom.toLowerCase()} at severity ${entry.severity} of 10 (${severityWord(entry.severity)})`];
  if (entry.durationMinutes !== undefined) bits.push(`lasting ${durationPhrase(entry.durationMinutes)}`);
  const stage = entry.context === "Not sure"
    ? "You weren't sure which stage this fits."
    : `You noted this while ${entry.context.toLowerCase()}.`;
  return `${bits.join(", ")}. ${stage}`;
}

export function sampleEntries(now = new Date()): SymptomEntry[] {
  const plan: [number, Symptom, number, number | undefined, string?][] = [
    [0, "Hot flashes", 6, 5, "Afternoon, after coffee."],
    [1, "Night sweats", 5, 30],
    [2, "Joint and muscular pain", 4, undefined, "Knees stiff in the morning."],
    [4, "Mood changes", 3, undefined],
    [5, "Hot flashes", 7, 8],
    [8, "Joint and muscular pain", 5, 60],
    [11, "Menstrual changes", 4, undefined, "Cycle later than usual."],
    [14, "Night sweats", 6, 20],
    [18, "Joint and muscular pain", 3, undefined],
    [22, "Hot flashes", 5, 4],
    [26, "Joint and muscular pain", 4, 45],
  ];
  return plan.map(([ago, symptom, severity, durationMinutes, notes], i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
    return {
      id: `sample-${i}`,
      date: toLocalDateKey(d),
      symptom,
      severity,
      durationMinutes,
      notes,
      context: "Not sure",
      createdAt: d.toISOString(),
      sample: true,
    };
  });
}
