import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { History, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { PageHeader } from "@/components/AppShell";
import { SymptomForm } from "@/components/SymptomForm";
import { SymptomSaved } from "@/components/SymptomSaved";
import { useApp } from "@/lib/store";
import { SYMPTOMS, type Symptom, type SymptomEntry } from "@/lib/symptoms";

export const Route = createFileRoute("/_authenticated/track")({
  validateSearch: (search: Record<string, unknown>): { symptom?: Symptom } => SYMPTOMS.includes(search["symptom"] as Symptom) ? { symptom: search["symptom"] as Symptom } : {},
  head: () => ({ meta: [
    { title: "Track Symptoms · MenoWise AI" },
    { name: "description", content: "Log a symptom with severity, duration and notes." },
    { property: "og:title", content: "Track Symptoms · MenoWise AI" },
    { property: "og:description", content: "Log a symptom with severity, duration and notes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Track,
});

export function Track() {
  const { addEntry } = useApp();
  const { symptom } = Route.useSearch();
  const navigate = useNavigate();
  const [savedEntry, setSavedEntry] = useState<SymptomEntry | null>(null);
  return <>
    <PageHeader tone="track" title="Track Symptoms" subtitle="Note what you're noticing. Only you decide what's relevant." />
    <div className="mb-4 flex flex-wrap gap-2">
      <Button asChild variant="outline" size="sm"><Link to="/history"><History className="h-4 w-4" />Symptom History</Link></Button>
      <Button asChild variant="outline" size="sm"><Link to="/symptoms"><Images className="h-4 w-4" />Explore Symptoms</Link></Button>
    </div>
    <div className="rounded-3xl bg-card p-6 shadow-soft md:p-8">
      {savedEntry ? <SymptomSaved entry={savedEntry} onAddAnother={() => setSavedEntry(null)} /> : <SymptomForm key={symptom} initial={{ symptom }} onSubmit={async (entry) => {
        const saved = await addEntry(entry);
        setSavedEntry(saved);
      }} onCancel={() => navigate({ to: "/dashboard" })} />}
    </div>
  </>;
}
