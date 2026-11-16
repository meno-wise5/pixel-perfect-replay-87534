import { useState } from "react";
import { CalendarDays, ClipboardList, Utensils } from "lucide-react";
import { PageHeader } from "./AppShell";
import { Button } from "./ui/button";
import { DietQuestionnaire } from "./DietQuestionnaire";
import { EMPTY_TRACKER, NutritionTracker, type TrackerData } from "./NutritionTracker";
import { NUTRITION_DISCLAIMER, type Answers } from "@/lib/nutrition";

export function NutritionWorkspace() {
  const [tab, setTab] = useState<"preferences" | "plan" | "tracker">("preferences");
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [data, setData] = useState<TrackerData>(EMPTY_TRACKER);
  return <>
    <PageHeader title="Food & Wellness" tone="quests" subtitle="Your food preferences, meals and water, at your own pace." action={<Utensils className="h-10 w-10 text-teal" strokeWidth={1.5} />} />
    <p role="note" className="mb-6 border-l-4 border-sunshine bg-sunshine/10 px-4 py-3 text-sm">Temporary workspace · Answers and entries disappear when you leave this page or refresh. Permanent saving and meal generation are not connected yet.</p>
    <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Food and wellness views"><Button variant={tab === "preferences" ? "default" : "outline"} aria-pressed={tab === "preferences"} onClick={() => setTab("preferences")}><ClipboardList className="h-4 w-4" />Preferences</Button><Button variant={tab === "plan" ? "default" : "outline"} aria-pressed={tab === "plan"} onClick={() => setTab("plan")}><CalendarDays className="h-4 w-4" />Weekly plan</Button><Button variant={tab === "tracker" ? "default" : "outline"} aria-pressed={tab === "tracker"} onClick={() => setTab("tracker")}><Utensils className="h-4 w-4" />Food & water</Button></div>
    <div hidden={tab !== "preferences"}><DietQuestionnaire saved={answers} onSave={setAnswers} /></div>
    {tab === "plan" && <section className="space-y-5 py-4"><h2 className="text-2xl font-semibold">Your weekly meal plan</h2><p className="text-muted-foreground">{answers ? "Your preferences are ready for this visit. Your meal plan is awaiting the n8n connection and approved food data." : "Complete your preferences first. Meal generation is awaiting the n8n connection and approved food data."}</p><p className="text-sm text-muted-foreground">No meals, portion sizes or nutrition values have been generated.</p>{answers?.menopause_symptoms.includes("Menstrual changes") && <p className="border-l-4 border-coral pl-4 text-sm">Please speak to a doctor about heavy, long-lasting or unexpected bleeding, or any symptom that worries you.</p>}<div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => setTab("preferences")}>{answers ? "Edit answers" : "Complete preferences"}</Button><Button disabled>Generate plan · awaiting connection</Button></div></section>}
    <div hidden={tab !== "tracker"}><NutritionTracker data={data} onChange={setData} meals={answers?.meals_per_day ?? 3} /></div>
    <p className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">{NUTRITION_DISCLAIMER}</p>
  </>;
}