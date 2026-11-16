import { useState } from "react";
import { CalendarDays, ClipboardList, Utensils, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { DietQuestionnaire } from "./DietQuestionnaire";
import { EMPTY_TRACKER, NutritionTracker, type TrackerData } from "./NutritionTracker";
import { NUTRITION_DISCLAIMER } from "@/lib/nutrition";
import { preferenceAnswers, type PreferenceInput } from "@/lib/nutrition-preferences";
import type { Tables } from "@/integrations/supabase/types";

type Plan = Pick<Tables<'nutrition_plans'>, 'id' | 'preference_id' | 'review_status' | 'created_at' | 'updated_at'>;
export function NutritionWorkspace({ saved, plans, onSave, onDelete }: { saved: Tables<'nutrition_preferences'> | null; plans: Plan[]; onSave: (input: PreferenceInput) => Promise<void>; onDelete: () => Promise<void> }) {
  const [tab, setTab] = useState<"preferences" | "plan" | "tracker">("preferences");
  const [data, setData] = useState<TrackerData>({ ...EMPTY_TRACKER, goal: saved?.hydration_goal ?? null, glass: saved?.glass_size_ml ?? 250 });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [reset, setReset] = useState(0);
  return <>
    <header className="mb-8 space-y-4 border-b border-border pb-6"><div className="flex items-center gap-2 text-sm font-semibold text-teal"><Utensils className="h-5 w-5" />Nutrition Planner</div><h1 className="max-w-3xl text-3xl font-semibold md:text-4xl">Eat Well. Feel Better. Your Food Journey, Your Way.</h1><p className="max-w-2xl text-muted-foreground">Discover practical food choices that fit your preferences, lifestyle and nutritional goals.</p></header>
    <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Nutrition views"><Button variant={tab === "preferences" ? "default" : "outline"} aria-pressed={tab === "preferences"} onClick={() => setTab("preferences")}><ClipboardList className="h-4 w-4" />Preferences</Button><Button variant={tab === "plan" ? "default" : "outline"} aria-pressed={tab === "plan"} onClick={() => setTab("plan")}><CalendarDays className="h-4 w-4" />Plan history</Button><Button variant={tab === "tracker" ? "default" : "outline"} aria-pressed={tab === "tracker"} onClick={() => setTab("tracker")}><Utensils className="h-4 w-4" />Food & water</Button></div>
    <div hidden={tab !== "preferences"}><DietQuestionnaire key={`${saved?.id ?? "new"}-${reset}`} saved={saved ? preferenceAnswers(saved) : null} onSave={async input => { await onSave(input); setData(d => ({ ...d, goal: input.hydration_goal, glass: input.glass_size_ml ?? 250 })); }} />{saved && <section className="mt-8 space-y-3 border-t border-border pt-5"><p className="text-xs text-muted-foreground">Last saved: {new Date(saved.updated_at).toLocaleString()}</p>{!confirmDelete ? <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" />Delete saved preferences</Button> : <><p className="text-sm">Delete your saved preferences? Previous plan history will be retained.</p><div className="flex flex-wrap gap-3"><Button variant="destructive" disabled={deleting} onClick={async () => { setDeleting(true); setError(""); try { await onDelete(); setReset(v => v + 1); setConfirmDelete(false); } catch { setError("Your preferences could not be deleted. Please try again."); } finally { setDeleting(false); } }}>{deleting ? "Deleting…" : "Confirm deletion"}</Button><Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</Button></div></>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</section>}</div>
    {tab === "plan" && <section className="space-y-5 py-4"><h2 className="text-2xl font-semibold">Your nutrition plan history</h2><p className="text-muted-foreground">Meal generation is not connected yet. No new meals or portions will be generated when you save preferences.</p>{plans.length === 0 ? <p className="text-sm text-muted-foreground">No saved nutrition plans yet.</p> : <ul className="divide-y divide-border">{plans.map(plan => <li key={plan.id} className="flex flex-wrap justify-between gap-3 py-4"><span>{new Date(plan.created_at).toLocaleDateString()}</span><span className="text-sm text-muted-foreground">{plan.review_status}{plan.preference_id === null ? " · Previous preferences removed" : ""}</span></li>)}</ul>}<Button variant="outline" onClick={() => setTab("preferences")}>{saved ? "Edit preferences" : "Complete preferences"}</Button></section>}
    <div hidden={tab !== "tracker"}><p role="note" className="mb-6 border-l-4 border-sunshine bg-sunshine/10 px-4 py-3 text-sm">Food diary, water logs and daily tags are temporary for this visit. Your questionnaire preferences are saved separately to your account.</p><NutritionTracker key={`${saved?.id ?? "new"}-${reset}`} data={data} onChange={setData} meals={saved?.meals_per_day ?? 3} /></div>
    <p className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">{NUTRITION_DISCLAIMER}</p>
  </>;
}
