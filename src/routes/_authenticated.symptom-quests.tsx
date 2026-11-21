import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { QuestActivities } from "@/components/QuestActivities";
import { SYMPTOM_QUESTS } from "@/lib/wellness";

export const Route = createFileRoute("/_authenticated/symptom-quests")({
  head: () => ({ meta: [
    { title: "Symptom Management Quests · MenoWise AI" },
    { name: "description", content: "Explore ten optional symptom-specific activities and privately record your completions." },
    { property: "og:title", content: "Symptom Management Quests · MenoWise AI" },
    { property: "og:description", content: "Explore ten optional symptom-specific activities and privately record your completions." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: SymptomQuests,
});

function SymptomQuests() {
  return <>
    <PageHeader tone="quests" title="Symptom Management Quests" subtitle="Optional, gentle activities — choose only what suits you." />
    <QuestActivities activities={SYMPTOM_QUESTS} />
  </>;
}