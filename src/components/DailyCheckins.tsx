import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Flower2, History, Leaf, Sprout } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { SymptomChoices } from "@/components/SymptomChoices";
import { DeliveryStatus } from "@/components/DeliveryStatus";
import { useApp } from "@/lib/store";
import { formatDate, toLocalDateKey, validateEntry, type ContextTag, type Symptom } from "@/lib/symptoms";
import { MOODS, MOOD_EMOJIS, type Mood } from "@/lib/wellness";
import { cn } from "@/lib/utils";

const STAGES = [
  { value: "Exploring perimenopause", label: "Exploring Perimenopause", icon: Sprout, tone: "text-coral bg-coral/10" },
  { value: "Exploring menopause", label: "Exploring Menopause", icon: Flower2, tone: "text-plum bg-plum/10" },
  { value: "Exploring postmenopause", label: "Exploring Postmenopause", icon: Leaf, tone: "text-teal bg-teal/10" },
] as const;

export function DailyCheckins({ initialSymptom }: { initialSymptom?: Symptom | undefined }) {
  const { addEntry, entries, profile, dataLoading, dataError, reloadData } = useApp();
  const today = toLocalDateKey(new Date());
  const [date, setDate] = useState(today);
  const [stage, setStage] = useState<ContextTag | null>(profile?.lifeStage ?? null);
  const [selected, setSelected] = useState<Symptom[]>(initialSymptom ? [initialSymptom] : []);
  const [severity, setSeverity] = useState(5);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  useEffect(() => { if (profile?.lifeStage) setStage((current) => current ?? profile.lifeStage); }, [profile?.lifeStage]);

  async function saveSymptoms(event: React.FormEvent) {
    event.preventDefault();
    if (!selected.length) { setError("Please select at least one symptom."); return; }
    if (!stage) { setError("Please choose your journey stage."); return; }
    const invalid = validateEntry({ date, symptom: selected[0], severity, context: stage });
    if (Object.keys(invalid).length || date > today) { setError("Please choose a valid date and severity from 0 to 10."); return; }
    setSaving(true);
    setError(null);
    try {
      for (const symptom of selected) {
        const saved = await addEntry({ date, symptom, severity, context: stage, ...(notes.trim() ? { notes: notes.trim() } : {}) });
        setSavedIds((current) => [...current, saved.id]);
        // Remove each saved choice immediately: a partial-save retry only submits unsaved symptoms.
        setSelected((current) => current.filter((item) => item !== symptom));
      }
      setNotes("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Your remaining symptoms couldn't be saved. Please try again.");
    } finally { setSaving(false); }
  }

  return <>
    <PageHeader tone="checkin" title="Daily Check-ins" subtitle="Every sensation tells a story. Capture yours at your own pace." />
    <Button asChild variant="outline" size="sm" className="mb-6"><Link to="/history"><History className="h-4 w-4" />Symptom History</Link></Button>
    {dataLoading && <p className="mb-4 text-sm text-muted-foreground">Loading your saved information…</p>}
    {dataError && <div role="alert" className="mb-4 flex flex-wrap items-center gap-3"><p>{dataError}</p><Button variant="outline" onClick={() => void reloadData()}>Try again</Button></div>}
    <form onSubmit={saveSymptoms} className="space-y-8" noValidate>
      <div className="space-y-2"><Label htmlFor="daily-date">Date</Label><Input id="daily-date" type="date" value={date} max={today} disabled={saving} onChange={(event) => { setDate(event.target.value); setSavedIds([]); }} className="max-w-xs bg-card" /></div>
      <fieldset className="space-y-3"><legend className="mb-3 text-lg font-semibold text-plum">Journey Stage</legend>
        <div className="grid gap-3 sm:grid-cols-3">{STAGES.map((item) => <Button key={item.value} type="button" variant="outline" aria-pressed={stage === item.value} disabled={saving} onClick={() => setStage(item.value)} className={cn("h-auto min-h-24 justify-start gap-3 whitespace-normal rounded-2xl bg-card px-4 py-5 text-left shadow-soft", stage === item.value && "border-plum ring-1 ring-plum")}><span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", item.tone)}><item.icon className="h-6 w-6" /></span><span>{item.label}</span></Button>)}</div>
      </fieldset>
      <fieldset className="space-y-3"><legend className="mb-3 text-lg font-semibold text-plum">Symptom Selection</legend><SymptomChoices selected={selected} disabled={saving} showInfo onToggle={(symptom) => setSelected((current) => current.includes(symptom) ? current.filter((item) => item !== symptom) : [...current, symptom])} /></fieldset>
      <div className="max-w-2xl space-y-4"><div className="flex items-center justify-between gap-4"><Label htmlFor="daily-severity">Severity (0–10)</Label><Input id="daily-severity" type="number" min={0} max={10} value={severity} disabled={saving} onChange={(event) => setSeverity(event.target.value === "" ? NaN : Number(event.target.value))} className="w-20 bg-card text-center" /></div><Slider min={0} max={10} step={1} value={[Number.isFinite(severity) ? severity : 0]} disabled={saving} onValueChange={([value]) => { if (value !== undefined) setSeverity(value); }} aria-label="Severity slider" /><div className="flex justify-between text-xs text-muted-foreground"><span>0 · none</span><span>10 · very strong</span></div></div>
      <div className="max-w-2xl space-y-2"><Label htmlFor="symptom-notes">Notes (optional)</Label><Textarea id="symptom-notes" value={notes} disabled={saving} onChange={(event) => setNotes(event.target.value)} placeholder="Anything you'd like to remember…" className="bg-card" /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" disabled={saving || dataLoading}>{saving ? "Saving…" : "Save Symptoms"}</Button>
    </form>
    {savedIds.length > 0 && <section aria-label="Saved symptoms" className="mt-6 space-y-4 border-t border-border pt-5"><p role="status" className="flex items-center gap-2 font-semibold text-teal"><Check className="h-5 w-5" />{savedIds.length} symptom {savedIds.length === 1 ? "entry" : "entries"} saved</p>{entries.filter((entry) => savedIds.includes(entry.id)).map((entry) => <div key={entry.id}><p className="mb-1 font-medium">{entry.symptom}</p><DeliveryStatus entry={entry} /></div>)}</section>}
    <DailyWellness date={date} today={today} />
  </>;
}

function DailyWellness({ date, today }: { date: string; today: string }) {
  const { checkins, saveCheckin, dataLoading } = useApp();
  const record = checkins.find((item) => item.date === date);
  const [mood, setMood] = useState<Mood | null>(null);
  const [sleep, setSleep] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setMood(record?.mood ?? null); setSleep(record?.sleepQuality ?? 3); setEnergy(record?.energyLevel ?? 3); setNotes(record?.notes ?? ""); setError(null); }, [date, record]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!mood) { setError("Please choose the mood that best fits your day."); return; }
    if (!date || date > today) { setError("Please choose a date that is not in the future."); return; }
    setSaving(true); setError(null);
    try { await saveCheckin({ date, mood, sleepQuality: sleep, energyLevel: energy, ...(notes.trim() ? { notes: notes.trim() } : {}) }); toast.success("Your daily check-in is saved"); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Your check-in couldn't be saved. Please try again."); }
    finally { setSaving(false); }
  }
  return <>
    <form onSubmit={submit} className="mt-12 space-y-9 border-t border-border pt-10">
      <h2 className="font-display text-3xl font-semibold text-plum">Daily Wellness Questions</h2>
      <fieldset disabled={saving} className="space-y-3"><legend className="mb-4 text-lg font-semibold text-plum">How was your mood today?</legend><div className="grid grid-cols-2 gap-4 sm:grid-cols-5">{MOODS.map((item) => <ResponseCard key={item} selected={mood === item} onClick={() => setMood(item)} emoji={MOOD_EMOJIS[item]} label={item} />)}</div></fieldset>
      <WellnessRating question="Did you sleep well today?" label="Sleep quality" value={sleep} onChange={setSleep} disabled={saving} options={[["😫", "Restless"], ["🥱", "Poor"], ["😐", "Fair"], ["😌", "Good"], ["😴", "Restful"]]} />
      <WellnessRating question="How were your energy levels today?" label="Energy level" value={energy} onChange={setEnergy} disabled={saving} options={[["🪫", "Very low"], ["😔", "Low"], ["🙂", "Moderate"], ["😊", "High"], ["⚡", "Very high"]]} />
      <div className="max-w-2xl space-y-2"><Label htmlFor="wellness-notes">Daily wellness notes (optional)</Label><Textarea id="wellness-notes" value={notes} disabled={saving} onChange={(event) => setNotes(event.target.value)} className="bg-card" /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" disabled={saving || dataLoading}>{saving ? "Saving…" : record ? "Update check-in" : "Save check-in"}</Button>
    </form>
    <section className="mt-10 border-t border-border pt-8"><h2 className="font-display text-2xl font-semibold text-plum">Recent check-ins</h2>{checkins.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Your saved check-ins will appear here.</p> : <ul className="mt-4 divide-y divide-border">{checkins.slice(0, 7).map((item) => <li key={item.id} className="py-4 text-sm"><p className="font-medium">{formatDate(item.date)}</p><p className="mt-1 text-muted-foreground">{MOOD_EMOJIS[item.mood]} {item.mood} · Sleep {item.sleepQuality}/5 · Energy {item.energyLevel}/5</p>{item.notes && <p className="mt-2 whitespace-pre-wrap break-words">{item.notes}</p>}</li>)}</ul>}</section>
  </>;
}

function ResponseCard({ selected, onClick, emoji, label, ariaLabel }: { selected: boolean; onClick: () => void; emoji: string; label: string; ariaLabel?: string }) {
  return <Button type="button" variant="outline" aria-label={ariaLabel ?? label} aria-pressed={selected} onClick={onClick} className={cn("h-auto min-h-28 flex-col gap-2.5 whitespace-normal rounded-2xl border-transparent bg-transparent px-3 py-4 shadow-none transition-transform hover:bg-transparent motion-safe:hover:-translate-y-1", selected && "bg-teal/10 text-teal hover:bg-teal/10")}><span aria-hidden="true" className="text-5xl leading-none">{emoji}</span><span className={cn("text-base", selected && "font-semibold text-teal")}>{label}</span></Button>;
}
function WellnessRating({ question, label, value, onChange, options, disabled }: { question: string; label: string; value: number; onChange: (value: number) => void; options: readonly (readonly [string, string])[]; disabled: boolean }) {
  return <fieldset disabled={disabled} className="space-y-3"><legend className="mb-4 text-lg font-semibold text-plum">{question}</legend><div className="grid grid-cols-2 gap-4 sm:grid-cols-5">{options.map(([emoji, text], index) => <ResponseCard key={text} selected={value === index + 1} onClick={() => onChange(index + 1)} emoji={emoji} label={text} ariaLabel={`${label} ${index + 1} out of 5`} />)}</div></fieldset>;
}