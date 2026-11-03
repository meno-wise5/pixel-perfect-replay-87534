import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { SymptomForm } from "@/components/SymptomForm";
import { useApp } from "@/lib/store";
import { SYMPTOMS, type Symptom } from "@/lib/symptoms";
import { sendEntryToN8n } from "@/lib/n8n.functions";

export const Route = createFileRoute("/_authenticated/track")({
  validateSearch: (s: Record<string, unknown>): { symptom?: Symptom } =>
    SYMPTOMS.includes(s["symptom"] as Symptom) ? { symptom: s["symptom"] as Symptom } : {},
  head: () => ({
    meta: [
      { title: "Track Symptoms · MenoWise AI" },
      { name: "description", content: "Log a symptom with severity, duration and notes." },
      { property: "og:title", content: "Track Symptoms · MenoWise AI" },
      { property: "og:description", content: "Log a symptom with severity, duration and notes." },
    ],
  }),
  component: Track,
});

function Track() {
  const { addEntry, session } = useApp();
  const { symptom } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title="Track Symptoms" subtitle="Note what you're noticing. Only you decide what's relevant." />
      <div className="rounded-3xl bg-card p-6 shadow-soft md:p-8">
        <SymptomForm
          key={symptom}
          initial={{ symptom }}
          onSubmit={(e) => {
            addEntry(e);
            toast.success("Symptom saved", { description: `${e.symptom} · ${e.severity}/10` });
            sendEntryToN8n({ data: { ...e, email: session?.email } })
              .then((r) => { if (!r.ok) toast.error("Couldn't send to n8n", { description: `Status ${r.status}` }); })
              .catch(() => toast.error("Couldn't send to n8n"));
            navigate({ to: "/dashboard" });
          }}
          onCancel={() => navigate({ to: "/dashboard" })}
        />
      </div>
    </>
  );
}
