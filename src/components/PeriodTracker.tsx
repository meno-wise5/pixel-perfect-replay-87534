import { useState } from "react";
import { addDays, addMonths, endOfMonth, endOfWeek, eachDayOfInterval, format, startOfMonth, startOfWeek } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Droplets, Save, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
import { Disclaimer, PageHeader } from "./AppShell";
import { cycleSummary, FLOWS, PAINS, PERIOD_SYMPTOMS, periodInputSchema, type PeriodEntry, type PeriodInput } from "@/lib/period";
import { parseDateKey, toLocalDateKey } from "@/lib/symptoms";
import { cn } from "@/lib/utils";

const FLOW_TONES = { None: "bg-muted text-foreground", Spotting: "bg-sunshine/35 text-foreground", Light: "bg-peach text-foreground", Medium: "bg-coral/30 text-foreground", Heavy: "bg-berry text-primary-foreground" };
type Props = { entries: PeriodEntry[]; onSave: (input: PeriodInput) => Promise<unknown>; onDelete: (id: string) => Promise<unknown> };

export function PeriodTracker({ entries, onSave, onDelete }: Props) {
  const today = toLocalDateKey(new Date());
  const [month, setMonth] = useState(startOfMonth(parseDateKey(today)));
  const [selected, setSelected] = useState(today);
  const summary = cycleSummary(entries, today);
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) });
  const record = entries.find((entry) => entry.date === selected);
  const future = selected > today;
  return <>
    <PageHeader title="Period Tracker" tone="track" subtitle="Your cycle, at your own rhythm." action={<CalendarDays className="h-10 w-10 text-berry" strokeWidth={1.5} />} />
    <div className="mb-8 grid grid-cols-2 gap-4 border-y border-border py-5 lg:grid-cols-4">
      <Stat label="Current cycle" value={summary.currentDay ? `Day ${summary.currentDay}` : "Not recorded"} />
      <Stat label="Average cycle" value={summary.average ? `${summary.average} days` : "Not enough records"} />
      <Stat label="Latest recorded period" value={summary.latest ? `${summary.latest.duration} day${summary.latest.duration === 1 ? "" : "s"}` : "Not recorded"} />
      <Stat label="Estimated next start" value={summary.estimated ? `${format(parseDateKey(summary.estimated.start), "d MMM")} – ${format(parseDateKey(summary.estimated.end), "d MMM")}` : "Not enough records"} />
    </div>
    <div className="grid items-start gap-8 xl:grid-cols-[1.2fr_1fr]">
      <section aria-label="Period calendar" className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 aria-live="polite" className="text-xl font-semibold">{format(month, "MMMM yyyy")}</h2>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Previous month" title="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => { setMonth(startOfMonth(parseDateKey(today))); setSelected(today); }}>Today</Button>
            <Button variant="ghost" size="icon" aria-label="Next month" title="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span key={day} className="py-2">{day}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const key = toLocalDateKey(day);
            const saved = entries.find((entry) => entry.date === key);
            const estimate = summary.estimated && key > today && key >= summary.estimated.start && key <= toLocalDateKey(addDays(parseDateKey(summary.estimated.end), summary.estimated.duration - 1));
            const current = summary.latest && key >= summary.latest.start && key <= today;
            return <Button key={key} variant="ghost" aria-label={`${format(day, "MMMM d, yyyy")}${saved ? `, ${saved.flow} flow, ${saved.pain} pain` : estimate ? ", estimated period" : ""}`} aria-pressed={key === selected} onClick={() => setSelected(key)} className={cn("relative h-auto min-w-0 flex-col gap-0 rounded-lg p-1 aspect-square text-sm", current && "bg-teal/10", estimate && "border border-dashed border-lavender bg-lavender/10", saved && FLOW_TONES[saved.flow], day.getMonth() !== month.getMonth() && "opacity-45", key === today && "font-bold underline underline-offset-4", key === selected && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
              <span>{format(day, "d")}</span><span aria-hidden className="h-3 text-[9px] leading-3">{saved ? "●" : estimate ? "○" : ""}</span>
            </Button>;
          })}
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Calendar legend">
          {FLOWS.slice(1).map((flow) => <li key={flow} className="flex items-center gap-1.5"><span className={cn("h-3 w-3 rounded-sm border border-border", FLOW_TONES[flow])} />{flow}</li>)}
          <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-teal/10 border border-teal" />Current cycle</li>
          <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-dashed border-lavender bg-lavender/10" />Estimated period</li>
          <li>● Saved record</li>
        </ul>
        <p className="mt-5 text-sm text-muted-foreground">{summary.estimated ? `Recent cycles ranged from ${summary.min} to ${summary.max} days. Shaded future dates are estimates, not confirmed periods. Timing may vary, especially with irregular cycles.` : "Future estimates appear after three recorded period starts. Irregular cycles may make timing less certain."}</p>
        <p className="mt-2 text-xs text-muted-foreground">Calculations use consecutive logged flow days; missing days can split a period. Spotting alone does not start a period unless marked as a new start. Durations reflect recorded days only. Estimates are not suitable for contraception.</p>
      </section>
      <section className="min-w-0 border-t border-border pt-6 xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0">
        <h2 className="mb-1 text-xl font-semibold">{format(parseDateKey(selected), "EEEE, d MMMM yyyy")}</h2>
        <p className="mb-5 text-sm text-muted-foreground">{future ? "Future date · estimates only" : record ? "Your saved daily record" : "A moment to note how you feel"}</p>
        {future ? <p className="text-sm text-muted-foreground">Daily records can be added for today and earlier dates.</p> : <PeriodEditor key={`${selected}-${record ? JSON.stringify(record) : "new"}`} date={selected} record={record} onSave={onSave} onDelete={onDelete} />}
      </section>
    </div>
    <section className="mt-10 border-t border-border pt-6">
      <h2 className="mb-4 text-xl font-semibold">Period history</h2>
      {!summary.periods.length ? <p className="text-sm text-muted-foreground">No periods recorded yet.</p> : <ul className="divide-y divide-border">{[...summary.periods].reverse().map((period) => <li key={period.start} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-medium">{format(parseDateKey(period.start), "d MMM yyyy")} – {format(parseDateKey(period.end), "d MMM yyyy")}</p><p className="text-sm text-muted-foreground">{period.duration} recorded day{period.duration === 1 ? "" : "s"} · {period.cycleLength === null ? "Cycle length pending next start" : `${period.cycleLength}-day cycle`}</p></div><Button variant="outline" size="sm" onClick={() => { setSelected(period.start); setMonth(startOfMonth(parseDateKey(period.start))); }}>View record</Button></li>)}</ul>}
    </section>
    <Disclaimer className="mt-8" />
  </>;
}
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-semibold">{value}</p></div>;
}
function PeriodEditor({ date, record, onSave, onDelete }: { date: string; record?: PeriodEntry | undefined } & Pick<Props, "onSave" | "onDelete">) {
  const [input, setInput] = useState<PeriodInput>(record ?? { date, flow: "None", pain: "None", symptoms: [], notes: "", periodStart: false });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setMessage("");
    const valid = periodInputSchema.safeParse(input);
    if (!valid.success) { setMessage(valid.error.issues[0]?.message ?? "Please check your entry."); return; }
    setBusy(true);
    try { await onSave(valid.data); setMessage("Your daily record is saved."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Your record couldn't be saved."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-5">
    <fieldset disabled={busy} className="space-y-5">
      <fieldset><legend className="mb-2 flex items-center gap-2 text-sm font-semibold"><Droplets className="h-4 w-4 text-coral" />Flow</legend><div className="flex flex-wrap gap-2">{FLOWS.map((flow) => <Button type="button" key={flow} variant={input.flow === flow ? "default" : "outline"} size="sm" aria-pressed={input.flow === flow} onClick={() => setInput({ ...input, flow, periodStart: flow === "None" ? false : input.periodStart })}>{flow}</Button>)}</div></fieldset>
      <Label className="flex items-center gap-2"><Checkbox checked={input.periodStart} disabled={input.flow === "None"} onCheckedChange={(checked) => setInput({ ...input, periodStart: checked === true })} />Start of a new period</Label>
      <fieldset><legend className="mb-2 text-sm font-semibold">Cramps &amp; Pain</legend><div className="flex flex-wrap gap-2">{PAINS.map((pain) => <Button type="button" key={pain} variant={input.pain === pain ? "default" : "outline"} size="sm" aria-pressed={input.pain === pain} onClick={() => setInput({ ...input, pain })}>{pain}</Button>)}</div></fieldset>
      <fieldset><legend className="mb-3 text-sm font-semibold">Other Symptoms</legend><div className="grid grid-cols-2 gap-x-3 gap-y-3">{PERIOD_SYMPTOMS.map((symptom) => <Label key={symptom} className="flex items-start gap-2 text-sm leading-5"><Checkbox className="mt-0.5" checked={input.symptoms.includes(symptom)} onCheckedChange={(checked) => setInput({ ...input, symptoms: checked === true ? [...input.symptoms, symptom] : input.symptoms.filter((item) => item !== symptom) })} />{symptom}</Label>)}</div></fieldset>
      <div><Label htmlFor="period-notes">Daily Notes</Label><Textarea id="period-notes" className="mt-2" maxLength={2000} value={input.notes} onChange={(event) => setInput({ ...input, notes: event.target.value })} placeholder="Anything you’d like to remember…" /></div>
      <div className="flex flex-wrap gap-2"><Button type="submit"><Save className="h-4 w-4" />{busy ? "Saving…" : record ? "Update record" : "Save record"}</Button>{record && <Button type="button" variant="ghost" className="text-destructive" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" />Delete</Button>}</div>
      {confirmDelete && record && <div role="alert" className="space-y-3 border-t border-border pt-3"><p className="text-sm">Delete this daily record? This cannot be undone.</p><div className="flex gap-2"><Button type="button" variant="destructive" onClick={async () => { setBusy(true); try { await onDelete(record.id); } catch (error) { setMessage(error instanceof Error ? error.message : "Deletion failed."); } finally { setBusy(false); } }}>Delete record</Button><Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button></div></div>}
    </fieldset>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>;
}