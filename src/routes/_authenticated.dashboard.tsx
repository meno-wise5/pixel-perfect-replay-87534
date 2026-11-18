import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarDays, CalendarHeart, ClipboardCheck, MessageCircleHeart, Milestone, Plus, Stethoscope } from "lucide-react";
import { Disclaimer, PageHeader } from "@/components/AppShell";
import { TrendsPanel } from "@/components/TrendsPanel";
import { DeliveryStatus } from "@/components/DeliveryStatus";
import { SymptomIcon } from "@/components/SymptomIcon";
import { Button } from "@/components/ui/button";
import { sortedEntries, useApp } from "@/lib/store";
import { describeEntry, SYMPTOMS, toLocalDateKey } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Dashboard · MenoWise AI" },
    { name: "description", content: "Your private space to track symptoms, check in daily, and review your saved journey." },
    { property: "og:title", content: "Dashboard · MenoWise AI" },
    { property: "og:description", content: "Your private space to track symptoms, check in daily, and review your saved journey." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

export function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return <section className={`lift-card rounded-3xl border border-border bg-card p-6 shadow-soft ${className}`}><h2 className="mb-4 text-xl font-semibold">{title}</h2>{children}</section>;
}

function Dashboard() {
  const { session, entries, checkins, quests, dataLoading } = useApp();
  const navigate = useNavigate();
  const recent = sortedEntries(entries).slice(0, 4);
  const today = toLocalDateKey(new Date());
  const todaysCheckin = checkins.find((item) => item.date === today);
  const questsToday = quests.filter((item) => toLocalDateKey(new Date(item.completedAt)) === today).length;

  return <>
    <p className="mb-3 inline-flex rounded-full bg-peach px-3 py-1 text-sm font-semibold text-berry">Hello, {session?.displayName} 🌿</p>
    <PageHeader title="Welcome to MenoWise AI" subtitle="Your personal space to track symptoms and explore reliable information." action={<Button size="lg" onClick={() => navigate({ to: "/track" })}><Plus className="h-4 w-4" /> Add Symptom</Button>} />
    <Disclaimer className="mb-6" />
    {dataLoading && <p className="mb-6 text-sm text-muted-foreground">Loading your saved records…</p>}
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Quick Symptom Check-in"><p className="mb-4 text-sm text-muted-foreground">What would you like to note today? Everyone's experience is different — log only what applies to you.</p><div className="flex flex-wrap gap-2">{SYMPTOMS.map((symptom) => <Button key={symptom} asChild variant="outline" className="symptom-choice h-auto whitespace-normal rounded-full px-3 py-2 text-left"><Link to="/track" search={{ symptom }}><SymptomIcon symptom={symptom} className="symptom-choice-icon h-8 w-8" />{symptom}</Link></Button>)}</div></Card>
      <Card title="My Recent Symptoms">
        {recent.length === 0 ? <p className="text-sm text-muted-foreground">No records available yet. Add your first symptom to get started.</p> : <ul className="divide-y divide-border">{recent.map((entry) => <li key={entry.id} className="flex items-start justify-between gap-3 py-3 text-sm"><div className="min-w-0 space-y-1"><p className="font-medium">{entry.symptom}</p><p className="text-muted-foreground">{describeEntry(entry)}</p><DeliveryStatus entry={entry} /></div><span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{entry.severity}/10</span></li>)}</ul>}
        <Link to="/history" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">View history <ArrowRight className="h-4 w-4" /></Link>
      </Card>
      <Card title="Symptom Trends" className="lg:col-span-2"><TrendsPanel entries={entries} /></Card>
      <Card title="Daily Check-in">
        <div className="flex items-start gap-3"><CalendarHeart className="mt-1 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{todaysCheckin ? `Today: ${todaysCheckin.mood} · Sleep ${todaysCheckin.sleepQuality}/5 · Energy ${todaysCheckin.energyLevel}/5` : "You haven't checked in today. Note your mood, sleep, and energy when you're ready."}</p></div>
        <Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/check-in" })}>{todaysCheckin ? "Update today's check-in" : "Check in today"}</Button>
      </Card>
      <Card title="Period Tracker"><div className="flex items-start gap-3"><CalendarDays className="mt-1 h-5 w-5 text-coral" /><p className="text-sm text-muted-foreground">Your flow, symptoms, daily notes, and cycle history.</p></div><Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/period" })}>Open period calendar</Button></Card>
      <Card title="Doctor-Visit Summary"><div className="flex items-start gap-3"><Stethoscope className="mt-1 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">Bring your menopause journey together in a simple summary for your next doctor's appointment.</p></div><Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/doctor-summary" })}>Prepare a summary</Button></Card>
      <Card title="Food & Wellness"><p className="text-sm text-muted-foreground">Food preferences, a temporary meal diary and your personal water record.</p><Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/nutrition" })}>Open food & wellness</Button></Card>
      <Card title="Wellness Quests"><div className="flex items-start gap-3"><ClipboardCheck className="mt-1 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{questsToday} of 3 optional wellness activities recorded today. No points or pressure.</p></div><Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/quests" })}>View wellness quests</Button></Card>
      <Card title="My Meno Journey"><div className="flex items-start gap-3"><Milestone className="mt-1 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{entries.length} saved symptoms, {checkins.length} check-ins, and {quests.length} completed wellness activities — all from your account.</p></div><Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/journey" })}>Open my journey</Button></Card>
      <Card title="Learn About Menopause"><p className="mb-4 text-sm text-muted-foreground">Plain-language guides to perimenopause, menopause and common symptoms.</p><Button variant="outline" onClick={() => navigate({ to: "/learn" })}><BookOpen className="h-4 w-4" /> Explore guides</Button></Card>
      <Card title="Ask MenoWise AI"><p className="mb-4 text-sm text-muted-foreground">Try a few preset questions. Answers are general information, never a diagnosis.</p><Button variant="outline" onClick={() => navigate({ to: "/assistant" })}><MessageCircleHeart className="h-4 w-4" /> Open assistant</Button></Card>
    </div>
  </>;
}
