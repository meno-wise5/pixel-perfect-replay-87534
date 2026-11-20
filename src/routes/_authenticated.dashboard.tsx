import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/AppShell";
import { TrendsPanel } from "@/components/TrendsPanel";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import imgJourney from "@/assets/cards/meno-journey.jpg";
import imgSymptomLog from "@/assets/cards/symptom-log.jpg";
import imgCheckin from "@/assets/cards/daily-checkin.jpg";
import imgPeriod from "@/assets/cards/period-calendar.jpg";
import imgNutrition from "@/assets/cards/nutrition.jpg";
import imgSymptomQuests from "@/assets/cards/symptom-quests.jpg";
import imgWellnessQuests from "@/assets/cards/wellness-quests.jpg";
import imgReports from "@/assets/cards/health-reports.jpg";
import imgDoctorVisit from "@/assets/cards/doctor-visit.jpg";
import imgWellnessSummary from "@/assets/cards/wellness-summary.jpg";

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

type Feature = {
  title: string;
  description: string;
  image: string;
  toolkit: string[];
  action?: { to: string; label: string };
};

const MY_HEALTH: Feature[] = [
  {
    title: "My Meno Journey",
    description: "Understand and follow your personal menopause journey.",
    image: imgJourney,
    toolkit: [
      "Understand the stages of your menopause journey.",
      "Track important milestones and changes.",
      "Maintain a personal health timeline.",
      "View your journey over time.",
    ],
    action: { to: "/journey", label: "Explore" },
  },
  {
    title: "Symptom Log",
    description: "Record symptoms and monitor their patterns.",
    image: imgSymptomLog,
    toolkit: [
      "Record symptoms and their severity.",
      "Track frequency and duration.",
      "Review previous symptom entries.",
      "Identify patterns over time.",
    ],
    action: { to: "/track", label: "Open" },
  },
  {
    title: "Daily Check-in",
    description: "Reflect on your daily wellbeing.",
    image: imgCheckin,
    toolkit: [
      "Record mood and energy levels.",
      "Track sleep quality and general wellbeing.",
      "Reflect on daily changes.",
      "Review your check-in history.",
    ],
    action: { to: "/check-in", label: "Open" },
  },
  {
    title: "Period Calendar",
    description: "Monitor your menstrual cycle and changes.",
    image: imgPeriod,
    toolkit: [
      "Record period dates.",
      "Track cycle patterns.",
      "View previous cycle history.",
      "Record changes in menstrual patterns.",
    ],
    action: { to: "/period", label: "Open" },
  },
];

const MY_WELLNESS: Feature[] = [
  {
    title: "My Nutrition",
    description: "Personalised nutrition support based on your saved preferences.",
    image: imgNutrition,
    toolkit: [
      "View your personalised 7-day meal plan.",
      "Explore balanced food choices.",
      "Review your saved nutrition preferences.",
      "Generate an updated plan when needed.",
    ],
    action: { to: "/nutrition", label: "Open" },
  },
  {
    title: "Symptom Management Quests",
    description: "Simple, practical lifestyle activities for everyday symptoms.",
    image: imgSymptomQuests,
    toolkit: [
      "Explore activities for sleep and relaxation.",
      "Try gentle movement and breathing exercises.",
      "Follow practical self-care suggestions.",
      "Track completed activities.",
    ],
  },
  {
    title: "My Wellness Quests",
    description: "Healthy lifestyle habits through achievable daily activities.",
    image: imgWellnessQuests,
    toolkit: [
      "Explore daily wellness challenges.",
      "Build healthy lifestyle routines.",
      "Track completed quests.",
      "Review your wellness progress.",
    ],
    action: { to: "/quests", label: "View" },
  },
];

const HEALTH_RECORDS: Feature[] = [
  {
    title: "My Health Reports",
    description: "Securely upload and access your personal health reports.",
    image: imgReports,
    toolkit: [
      "Upload health reports in supported formats.",
      "View previously uploaded reports.",
      "Access and manage saved reports.",
      "Select reports for a Wellness Summary.",
    ],
    action: { to: "/reports", label: "Open" },
  },
  {
    title: "Doctor-Visit Summary",
    description: "A concise, professional summary to share with your healthcare professional.",
    image: imgDoctorVisit,
    toolkit: [
      "Summarise symptom history.",
      "Include daily check-in information.",
      "Include period-tracking information.",
      "Include relevant wellness activities and journey milestones.",
      "Generate a concise one- or two-paragraph summary.",
    ],
    action: { to: "/doctor-summary", label: "Open" },
  },
  {
    title: "Wellness Summary",
    description: "A personalised overview of your wellness information in plain language.",
    image: imgWellnessSummary,
    toolkit: [
      "Review your overall wellness information.",
      "Understand relevant findings from uploaded reports in plain language.",
      "Explore practical lifestyle modifications.",
      "Identify points to discuss with a healthcare professional.",
    ],
    action: { to: "/wellness-summary", label: "Open" },
  },
];

const SECTIONS = [
  {
    id: "health",
    label: "My Health",
    description: "Your journey, symptom log, daily check-ins and period calendar.",
    image: imgJourney,
    features: MY_HEALTH,
  },
  {
    id: "wellness",
    label: "My Wellness",
    description: "Personalised nutrition and gentle wellness quests.",
    image: imgNutrition,
    features: MY_WELLNESS,
  },
  {
    id: "records",
    label: "Health Records",
    description: "Reports and summaries to keep and share with your doctor.",
    image: imgDoctorVisit,
    features: HEALTH_RECORDS,
  },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function FeatureCard({ feature }: { feature: Feature }) {
  const [open, setOpen] = useState(false);
  const panelId = `toolkit-${feature.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section className="lift-card group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition-shadow duration-300 hover:shadow-lg">
      <div className="overflow-hidden">
        <img
          src={feature.image}
          alt=""
          loading="lazy"
          width={1344}
          height={768}
          className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-semibold">{feature.title}</h3>
        <p className="text-sm text-muted-foreground">{feature.description}</p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm font-semibold transition-colors hover:bg-secondary"
        >
          Your Toolkit
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} />
        </button>
        <div
          id={panelId}
          className={cn("grid transition-all duration-300 ease-in-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
        >
          <ul className="min-h-0 space-y-1.5 overflow-hidden rounded-xl bg-muted/60 px-4 text-sm text-muted-foreground transition-[padding] duration-300 aria-hidden:py-0 py-3 list-disc list-inside" aria-hidden={!open}>
            {feature.toolkit.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
        <div className="mt-auto pt-1">
          {feature.action ? (
            <Button asChild variant="outline" className="w-full">
              <Link to={feature.action.to}>{feature.action.label} <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          ) : (
            <Button variant="outline" className="w-full" disabled>
              <Sparkles className="h-4 w-4" /> Coming soon
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function Dashboard() {
  const { session, entries, dataLoading } = useApp();
  const [sectionId, setSectionId] = useState<SectionId | null>(null);
  const active = SECTIONS.find((item) => item.id === sectionId);

  return <>
    <p className="mb-3 inline-flex rounded-full bg-peach px-3 py-1 text-sm font-semibold text-berry">Hello, {session?.displayName} 🌿</p>
    <PageHeader title="Welcome to MenoWise AI" subtitle="Your companion to help you through your Meno journey." />
    {dataLoading && <p className="mb-6 text-sm text-muted-foreground">Loading your saved records…</p>}

    {!active ? (
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {SECTIONS.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => setSectionId(section.id)}
            className="lift-card group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card text-left shadow-soft transition-shadow duration-300 hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <div className="overflow-hidden">
              <img
                src={section.image}
                alt=""
                loading="lazy"
                width={1344}
                height={768}
                className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <h3 className="text-lg font-semibold">{section.label}</h3>
              <p className="text-sm text-muted-foreground">{section.description}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-primary">
                Open <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
    ) : (
      <>
        <button
          type="button"
          onClick={() => setSectionId(null)}
          className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-muted px-4 py-2 text-sm font-semibold transition-colors hover:bg-secondary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </button>
        <h2 className="mb-4 text-xl font-semibold">{active.label}</h2>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {active.features.map((feature) => <FeatureCard key={feature.title} feature={feature} />)}
        </div>
        {active.id === "health" && (
          <section className="lift-card mt-6 rounded-3xl border border-border bg-card p-6 shadow-soft">
            <h2 className="mb-4 text-xl font-semibold">Symptom Trends</h2>
            <TrendsPanel entries={entries} />
          </section>
        )}
      </>
    )}
  </>;
}
