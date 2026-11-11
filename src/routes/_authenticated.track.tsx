import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { SymptomForm } from "@/components/SymptomForm";
import { useApp } from "@/lib/store";
import { SYMPTOMS, type Symptom } from "@/lib/symptoms";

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

function Track() {
  const { addEntry } = useApp();
  const { symptom } = Route.useSearch();
  const navigate = useNavigate();
  return <>
    <PageHeader title="Track Symptoms" subtitle="Note what you're noticing. Only you decide what's relevant." />
    <div className="rounded-3xl bg-card p-6 shadow-soft md:p-8">
      <SymptomForm key={symptom} initial={{ symptom }} onSubmit={async (entry) => {
        await addEntry(entry);
        toast.success("Symptom saved", { description: `${entry.symptom} · ${entry.severity}/10` });
        await navigate({ to: "/dashboard" });
      }} onCancel={() => navigate({ to: "/dashboard" })} />
    </div>
  </>;
}
