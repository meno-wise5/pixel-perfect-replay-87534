import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { QuestActivities } from "@/components/QuestActivities";
import { WELLNESS_QUESTS } from "@/lib/wellness";

export const Route = createFileRoute("/_authenticated/quests")({
  head: () => ({ meta: [
    { title: "Wellness Quests · MenoWise AI" },
    { name: "description", content: "Choose gentle wellness activities and keep a private record of completions." },
    { property: "og:title", content: "Wellness Quests · MenoWise AI" },
    { property: "og:description", content: "Choose gentle wellness activities and keep a private record of completions." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: WellnessQuests,
});

function WellnessQuests() {
  return <>
    <PageHeader tone="quests" title="Wellness Quests" subtitle="Optional, gentle activities for your day. No points, streaks, or pressure — choose only what suits you." />
    <QuestActivities activities={WELLNESS_QUESTS} />
  </>;
}
