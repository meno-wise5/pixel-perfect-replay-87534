import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/lib/store";
import { formatDate, toLocalDateKey } from "@/lib/symptoms";
import { MOODS, MOOD_EMOJIS, type Mood } from "@/lib/wellness";
import { SymptomIcon } from "@/components/SymptomIcon";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/check-in")({
  head: () => ({ meta: [
    { title: "Daily Check-in · MenoWise AI" },
    { name: "description", content: "Record your mood, sleep, energy, and notes for the day." },
    { property: "og:title", content: "Daily Check-in · MenoWise AI" },
    { property: "og:description", content: "Record your mood, sleep, energy, and notes for the day." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DailyCheckinPage,
});

function DailyCheckinPage() {
  const { checkins, saveCheckin, dataLoading, entries } = useApp();
  const today = toLocalDateKey(new Date());
  const todaysRecord = checkins.find((item) => item.date === today);
  const [date, setDate] = useState(today);
  const [mood, setMood] = useState<Mood | null>(null);
  const [sleepQuality, setSleepQuality] = useState(3);
  const [energyLevel, setEnergyLevel] = useState(3);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const daysSymptoms = [...new Set(entries.filter((entry) => entry.date === date).map((entry) => entry.symptom))];

  useEffect(() => {
    if (!todaysRecord) return;
    setDate(todaysRecord.date);
    setMood(todaysRecord.mood);
    setSleepQuality(todaysRecord.sleepQuality);
    setEnergyLevel(todaysRecord.energyLevel);
    setNotes(todaysRecord.notes || "");
  }, [todaysRecord]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mood) {
      toast.error("Please choose the mood that best fits your day.");
      return;
    }
    if (date > today) {
      toast.error("The check-in date can't be in the future.");
      return;
    }
    setSaving(true);
    try {
      await saveCheckin({ date, mood, sleepQuality, energyLevel, notes: notes.trim() || undefined });
      toast.success(date === today ? "Today's check-in is saved" : "Your check-in is saved");
    } catch (error) {
      toast.error("Check-in couldn't be saved", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  };

  return <>
    <PageHeader tone="checkin" title="Daily Check-in" subtitle="A quiet moment to note how things feel today. There are no right or wrong answers." />
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={submit} className="space-y-6 rounded-3xl bg-card p-6 shadow-soft md:p-8">
        <div className="space-y-2"><Label htmlFor="checkin-date">Date</Label><Input id="checkin-date" type="date" max={today} value={date} onChange={(event) => setDate(event.target.value)} className="max-w-xs" /></div>
        <fieldset className="space-y-3"><legend className="text-sm font-medium">How would you describe your mood?</legend><div className="flex flex-wrap gap-2">{MOODS.map((item) => <button key={item} type="button" aria-pressed={mood === item} onClick={() => setMood(item)} className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-transform hover:-translate-y-0.5", mood === item ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary")}><span aria-hidden="true" className="text-lg leading-none">{MOOD_EMOJIS[item]}</span>{item}</button>)}</div></fieldset>
        <section className="space-y-3 rounded-2xl bg-secondary/50 p-4">
          <h2 className="text-sm font-medium">Symptoms logged on {formatDate(date)}</h2>
          {daysSymptoms.length === 0 ? <p className="text-sm text-muted-foreground">No symptoms logged for this date yet. You can add them from the symptom tracker.</p> : <ul className="flex flex-wrap gap-3">{daysSymptoms.map((item) => <li key={item} className="flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-sm shadow-soft"><SymptomIcon symptom={item} className="h-7 w-7" />{item}</li>)}</ul>}
        </section>
        <Rating label="Sleep quality" value={sleepQuality} onChange={setSleepQuality} low="Restless" high="Restful" />
        <Rating label="Energy level" value={energyLevel} onChange={setEnergyLevel} low="Very low" high="Very high" />
        <div className="space-y-2"><Label htmlFor="checkin-notes">Notes (optional)</Label><Textarea id="checkin-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Anything you'd like to remember about today…" /></div>
        <Button type="submit" size="lg" disabled={saving || dataLoading}>{saving ? "Saving…" : todaysRecord && date === today ? "Update today's check-in" : "Save check-in"}</Button>
      </form>
      <section className="rounded-3xl bg-card p-6 shadow-soft">
        <h2 className="text-xl font-semibold">Recent check-ins</h2>
        {checkins.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Your saved check-ins will appear here.</p> : <ul className="mt-4 divide-y divide-border">{checkins.slice(0, 7).map((item) => <li key={item.id} className="py-4 text-sm"><p className="font-medium">{formatDate(item.date)}</p><p className="mt-1 text-muted-foreground"><span aria-hidden="true" className="mr-1">{MOOD_EMOJIS[item.mood]}</span>{item.mood} · Sleep {item.sleepQuality}/5 · Energy {item.energyLevel}/5</p>{item.notes && <p className="mt-2">{item.notes}</p>}</li>)}</ul>}
      </section>
    </div>
  </>;
}

function Rating({ label, value, onChange, low, high }: { label: string; value: number; onChange: (value: number) => void; low: string; high: string }) {
  return <fieldset className="space-y-3"><legend className="text-sm font-medium">{label}</legend><div className="flex items-center gap-2">{[1, 2, 3, 4, 5].map((number) => <button key={number} type="button" aria-label={`${label} ${number} out of 5`} aria-pressed={value === number} onClick={() => onChange(number)} className={cn("h-10 w-10 rounded-full border text-sm font-semibold", value === number ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary")}>{number}</button>)}</div><div className="flex justify-between text-xs text-muted-foreground"><span>1 · {low}</span><span>5 · {high}</span></div></fieldset>;
}
