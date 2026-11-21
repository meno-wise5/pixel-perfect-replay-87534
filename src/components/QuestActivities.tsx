import { useRef, useState } from "react";
import { Check, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { toLocalDateKey } from "@/lib/symptoms";
import type { Quest, QuestName } from "@/lib/wellness";

const accents = ["border-teal", "border-coral", "border-sunshine"] as const;
const iconTones = ["bg-teal/25", "bg-coral/25", "bg-sunshine/25"] as const;

export function QuestActivities({ activities }: { activities: readonly Quest[] }) {
  const { quests, completeQuest } = useApp();
  const [saving, setSaving] = useState<QuestName | null>(null);
  const inFlight = useRef(false);
  const today = toLocalDateKey(new Date());
  const names = new Set(activities.map((quest) => quest.name));
  const completions = quests.filter((item) => names.has(item.questName));
  const completedToday = new Set(completions.filter((item) => toLocalDateKey(new Date(item.completedAt)) === today).map((item) => item.questName));

  const complete = async (questName: QuestName) => {
    if (inFlight.current || completedToday.has(questName)) return;
    inFlight.current = true;
    setSaving(questName);
    try {
      await completeQuest(questName);
    } catch (error) {
      toast.error("Completion couldn't be saved", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      inFlight.current = false;
      setSaving(null);
    }
  };

  return <>
    <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
      {activities.map((quest, i) => {
        const done = completedToday.has(quest.name);
        return <section key={quest.name} aria-label={quest.name} className={`lift-card flex h-80 flex-col rounded-3xl border-t-4 bg-card p-6 shadow-soft ${accents[i % 3]}`}>
          <span className={`mb-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink ${iconTones[i % 3]}`}>{done ? <Check className="h-5 w-5" /> : <ClipboardCheck className="h-5 w-5" />}</span>
          <h2 className="text-xl font-semibold">{quest.name}</h2>
          <div className="mt-2 flex-1">
            <p className="text-sm leading-relaxed text-muted-foreground">{quest.description}</p>
            {quest.name === "Vaginal Dryness" && <p role="note" className="mt-2 text-sm font-semibold text-plum">Medical Advice Needed</p>}
          </div>
          <Button className="mt-6 shrink-0" variant={done ? "outline" : "default"} disabled={done || saving !== null} onClick={() => void complete(quest.name)}>{saving === quest.name ? "Saving…" : done ? "Completed today" : "Mark as Complete"}</Button>
        </section>;
      })}
    </div>
    <section className="mt-6 rounded-3xl bg-card p-6 shadow-soft">
      <h2 className="text-xl font-semibold">Your Completed Activities</h2>
      {completions.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Completed activities will be saved here.</p> : <ul className="mt-4 divide-y divide-border">{completions.map((item) => <li key={item.id} className="flex items-center gap-3 py-3 text-sm"><Check className="h-4 w-4 shrink-0 text-primary" /><span>{item.questName}</span><time className="ml-auto shrink-0 text-xs text-muted-foreground">{new Date(item.completedAt).toLocaleDateString()}</time></li>)}</ul>}
    </section>
  </>;
}