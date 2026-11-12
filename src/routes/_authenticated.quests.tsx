import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { toLocalDateKey } from "@/lib/symptoms";
import { WELLNESS_QUESTS, type QuestName } from "@/lib/wellness";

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
  const { quests, completeQuest } = useApp();
  const [saving, setSaving] = useState<QuestName | null>(null);
  const today = toLocalDateKey(new Date());
  const completedToday = new Set(quests.filter((item) => toLocalDateKey(new Date(item.completedAt)) === today).map((item) => item.questName));

  const complete = async (questName: QuestName) => {
    setSaving(questName);
    try {
      await completeQuest(questName);
      toast.success("Wellness activity recorded");
    } catch (error) {
      toast.error("Completion couldn't be saved", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(null);
    }
  };

  return <>
    <PageHeader tone="quests" title="Wellness Quests" subtitle="Optional, gentle activities for your day. No points, streaks, or pressure — choose only what suits you." />
    <div className="grid gap-4 md:grid-cols-3">
      {WELLNESS_QUESTS.map((quest, i) => {
        const done = completedToday.has(quest.name);
        return <section key={quest.name} className="lift-card flex flex-col rounded-3xl border-t-4 bg-card p-6 shadow-soft" style={{ borderTopColor: ["var(--teal)", "var(--coral)", "var(--sunshine)"][i % 3] }}>
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full text-ink" style={{ background: `color-mix(in oklab, ${["var(--teal)", "var(--coral)", "var(--sunshine)"][i % 3]} 25%, white)` }}>{done ? <Check className="h-5 w-5" /> : <ClipboardCheck className="h-5 w-5" />}</span>
          <h2 className="text-xl font-semibold">{quest.name}</h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{quest.description}</p>
          <Button className="mt-6" variant={done ? "outline" : "default"} disabled={done || saving !== null} onClick={() => void complete(quest.name)}>{saving === quest.name ? "Saving…" : done ? "Completed today" : "Mark as complete"}</Button>
        </section>;
      })}
    </div>
    <section className="mt-6 rounded-3xl bg-card p-6 shadow-soft">
      <h2 className="text-xl font-semibold">Your completed activities</h2>
      {quests.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Completed activities will be saved here.</p> : <ul className="mt-4 divide-y divide-border">{quests.slice(0, 10).map((item) => <li key={item.id} className="flex items-center gap-3 py-3 text-sm"><Check className="h-4 w-4 text-primary" /><span>{item.questName}</span><time className="ml-auto text-xs text-muted-foreground">{new Date(item.completedAt).toLocaleDateString()}</time></li>)}</ul>}
    </section>
  </>;
}
