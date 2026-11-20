import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Activity, CalendarHeart, ClipboardCheck, Droplets, History, HeartPulse } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { TrendsPanel } from "@/components/TrendsPanel";
import { JourneyPeriodTrends } from "@/components/JourneyPeriodTrends";
import { SymptomIcon } from "@/components/SymptomIcon";
import { Button } from "@/components/ui/button";
import { useApp, sortedEntries } from "@/lib/store";
import { countBySymptom, durationPhrase, formatDate } from "@/lib/symptoms";
import { getPeriodEntries } from "@/lib/period.functions";
import savedImage from "@/assets/journey/saved.webp.asset.json";
import historyImage from "@/assets/journey/history.webp.asset.json";
import checkinsImage from "@/assets/journey/checkins.webp.asset.json";
import wellnessImage from "@/assets/journey/wellness.webp.asset.json";
import symptomImage from "@/assets/journey/symptom-tracker.webp.asset.json";
import periodImage from "@/assets/journey/period-tracker.webp.asset.json";

const JOURNEY_CARDS = [
  { title: "Saved Symptoms", image: savedImage.url, alt: "A woman reflecting with a hand near her heart and botanical details", tone: "border-berry/30", accent: "bg-berry/10 text-berry" },
  { title: "Symptoms History", image: historyImage.url, alt: "A wellness journal and calendar beside lavender flowers", tone: "border-lavender/30", accent: "bg-lavender/10 text-plum" },
  { title: "Recent Daily Check-ins", image: checkinsImage.url, alt: "A woman enjoying a quiet moment of reflection by a sunny window", tone: "border-lavender/30", accent: "bg-lavender/10 text-plum" },
  { title: "Recent Wellness Activities", image: wellnessImage.url, alt: "A woman gently stretching in a sunlit garden", tone: "border-teal/30", accent: "bg-teal/10 text-teal" },
  { title: "Symptoms Tracker", image: symptomImage.url, alt: "A woman beside decorative wellness tracking motifs", tone: "border-plum/30", accent: "bg-berry/10 text-berry" },
  { title: "Periods Tracker", image: periodImage.url, alt: "A calendar with a cycle-inspired ribbon and delicate flowers", tone: "border-coral/30", accent: "bg-coral/10 text-berry" },
] as const;
type JourneyTitle = typeof JOURNEY_CARDS[number]["title"];

const periodQuery = queryOptions({ queryKey: ["my-period-entries"], queryFn: () => getPeriodEntries() });

export const Route = createFileRoute("/_authenticated/journey")({
  loader: ({ context }) => context.queryClient.ensureQueryData(periodQuery),
  head: () => ({ meta: [
    { title: "My Meno Journey · MenoWise AI" },
    { name: "description", content: "Your saved symptoms, history, check-ins, wellness activities and recorded menstrual health trends in one personal journey." },
    { property: "og:title", content: "My Meno Journey · MenoWise AI" },
    { property: "og:description", content: "Your saved symptoms, history, check-ins, wellness activities and recorded menstrual health trends in one personal journey." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: MyMenoJourney,
  pendingComponent: () => <p className="py-8 text-muted-foreground">Loading your journey…</p>,
  errorComponent: JourneyError,
});

function JourneyError() {
  const router = useRouter();
  return <div role="alert" className="space-y-4"><p>Your journey couldn't be loaded. Your saved records have not changed.</p><Button onClick={() => void router.invalidate()}>Try again</Button></div>;
}

function MyMenoJourney() {
  const [selected, setSelected] = useState<JourneyTitle | null>(null);
  const cardRefs = useRef(new Map<JourneyTitle, HTMLButtonElement>());
  const detailRef = useRef<HTMLDivElement>(null);
  const { entries, checkins, quests, dataLoading, dataError, reloadData } = useApp();
  const { data: periods } = useSuspenseQuery(periodQuery);
  const saved = sortedEntries(entries);
  const counts = countBySymptom(entries).filter((item) => item.count > 0);
  const recentCheckins = [...checkins].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const recentQuests = [...quests].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 4);
  function openSection(title: JourneyTitle) {
    setSelected(title);
    requestAnimationFrame(() => {
      detailRef.current?.focus({ preventScroll: true });
      detailRef.current?.scrollIntoView({ block: "start" });
    });
  }
  function backToOverview() {
    const previous = selected;
    setSelected(null);
    requestAnimationFrame(() => { if (previous) cardRefs.current.get(previous)?.focus(); });
  }

  return <>
    <PageHeader tone="journey" title="My Meno Journey" subtitle="Your journey, your pace. We are here with you." />
    {dataLoading && <p role="status" className="mb-5 text-sm text-muted-foreground">Loading your saved information…</p>}
    {dataError && <div role="alert" className="mb-5 flex flex-wrap items-center gap-3"><p>Your saved information couldn't be loaded.</p><Button variant="outline" size="sm" onClick={() => void reloadData()}>Try again</Button></div>}
    {selected === null ? <div aria-label="Journey sections" className="grid auto-rows-fr grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
      {JOURNEY_CARDS.map((card) => <Button
        key={card.title}
        ref={(element) => { if (element) cardRefs.current.set(card.title, element); else cardRefs.current.delete(card.title); }}
        variant="ghost"
        aria-label={card.title}
        onClick={() => openSection(card.title)}
        className={`group flex h-auto min-w-0 flex-col items-stretch justify-start gap-0 overflow-hidden rounded-lg border bg-card p-0 text-left whitespace-normal shadow-soft transition duration-300 hover:bg-card motion-safe:hover:-translate-y-1 focus-visible:ring-2 ${card.tone}`}
      >
        <span className="block aspect-[4/3] w-full overflow-hidden"><img src={card.image} alt={card.alt} className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-105" /></span>
        <span className="flex min-h-28 w-full flex-1 flex-col items-start justify-between gap-3 px-3 py-4 sm:flex-row sm:items-center sm:gap-2 sm:px-5">
          <span className="min-w-0 font-display text-base font-semibold leading-snug text-plum sm:text-xl">{card.title}</span>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${card.accent}`} aria-hidden="true"><ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" /></span>
        </span>
      </Button>)}
    </div> : <div ref={detailRef} tabIndex={-1} className="scroll-mt-6 outline-none">
      <Button variant="outline" onClick={backToOverview} className="mb-5"><ArrowLeft className="h-4 w-4" />Back to My Meno Journey</Button>
      {selected === "Saved Symptoms" &&
      <JourneySection title="Saved Symptoms" icon={<HeartPulse className="h-5 w-5" />} tone="text-berry bg-berry/10" footer={<JourneyLink to="/history">View saved symptoms</JourneyLink>}>
        <p className="mb-4 text-sm text-muted-foreground"><span className="mr-2 text-3xl font-semibold text-berry">{entries.length}</span>saved symptom {entries.length === 1 ? "entry" : "entries"}</p>
        {counts.length ? <ul className="divide-y divide-border">{counts.map((item) => <li key={item.symptom} className="flex items-center gap-3 py-2 text-sm"><SymptomIcon symptom={item.symptom} className="h-5 w-5 shrink-0 text-berry" /><span className="flex-1">{item.symptom}</span><span className="font-semibold tabular-nums">{item.count}</span></li>)}</ul> : <Empty>No symptoms saved yet. Your entries will appear here when you're ready.</Empty>}
      </JourneySection>}
      {selected === "Symptoms History" &&
      <JourneySection title="Symptoms History" icon={<History className="h-5 w-5" />} tone="text-coral bg-coral/10" footer={<JourneyLink to="/history">View full symptom history</JourneyLink>}>
        {saved.length ? <ul className="divide-y divide-border">{saved.slice(0, 4).map((item) => <li key={item.id} className="py-3 text-sm"><p className="font-medium">{item.symptom}</p><p className="mt-1 text-muted-foreground">{formatDate(item.date)} · Severity {item.severity}/10{item.durationMinutes !== undefined ? ` · ${durationPhrase(item.durationMinutes)}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{item.context}</p>{item.notes && <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{item.notes}</p>}</li>)}</ul> : <Empty>Your previously recorded symptoms will appear here.</Empty>}
      </JourneySection>}
      {selected === "Recent Daily Check-ins" &&
      <JourneySection title="Recent Daily Check-ins" icon={<CalendarHeart className="h-5 w-5" />} tone="text-lavender bg-lavender/10" footer={<JourneyLink to="/check-in">Open daily check-in</JourneyLink>}>
        {recentCheckins.length ? <ul className="divide-y divide-border">{recentCheckins.map((item) => <li key={item.id} className="py-3 text-sm"><p className="font-medium">{formatDate(item.date)}</p><p className="mt-1 text-muted-foreground">{item.mood} · Sleep {item.sleepQuality}/5 · Energy {item.energyLevel}/5</p>{item.notes && <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{item.notes}</p>}</li>)}</ul> : <Empty>No daily check-ins saved yet.</Empty>}
      </JourneySection>}
      {selected === "Recent Wellness Activities" &&
      <JourneySection title="Recent Wellness Activities" icon={<ClipboardCheck className="h-5 w-5" />} tone="text-teal bg-teal/10" footer={<JourneyLink to="/quests">View wellness quests</JourneyLink>}>
        {recentQuests.length ? <ul className="divide-y divide-border">{recentQuests.map((item) => <li key={item.id} className="py-3 text-sm"><p className="font-medium">{item.questName}</p><p className="mt-1 text-muted-foreground">{new Date(item.completedAt).toLocaleString()}</p></li>)}</ul> : <Empty>No wellness activities recorded yet.</Empty>}
      </JourneySection>}
      {selected === "Symptoms Tracker" &&
      <JourneySection title="Symptoms Tracker" icon={<Activity className="h-5 w-5" />} tone="text-berry bg-berry/10">
        <TrendsPanel entries={entries} showSummary={false} stacked />
      </JourneySection>}
      {selected === "Periods Tracker" &&
      <JourneySection title="Periods Tracker" icon={<Droplets className="h-5 w-5" />} tone="text-teal bg-teal/10" footer={<JourneyLink to="/period">Open period tracker</JourneyLink>}>
        <JourneyPeriodTrends entries={periods} />
      </JourneySection>}
    </div>}
  </>;
}

function JourneySection({ title, icon, tone, footer, children }: { title: string; icon: ReactNode; tone: string; footer?: ReactNode; children: ReactNode }) {
  return <section aria-label={title} className="flex min-w-0 flex-col border-t border-border px-1 py-6 sm:px-3">
    <div className="mb-5 flex items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}>{icon}</span><h2 className="min-w-0 text-xl font-semibold">{title}</h2></div>
    <div className="flex-1">{children}</div>
    {footer && <div className="mt-5 border-t border-border pt-4">{footer}</div>}
  </section>;
}
function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-sm text-muted-foreground">{children}</p>;
}
function JourneyLink({ to, children }: { to: "/history" | "/check-in" | "/quests" | "/period"; children: ReactNode }) {
  return <Button asChild variant="link" className="h-auto justify-start whitespace-normal p-0 text-sm"><Link to={to}>{children}<ArrowRight className="h-4 w-4 shrink-0" /></Link></Button>;
}
