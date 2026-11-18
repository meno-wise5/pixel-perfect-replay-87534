import { useRef, useState } from "react";
import { CalendarDays, ClipboardList, Loader2, Sparkles, Trash2, Utensils } from "lucide-react";
import { Button } from "./ui/button";
import { DietQuestionnaire } from "./DietQuestionnaire";
import { EMPTY_TRACKER, NutritionTracker, type TrackerData } from "./NutritionTracker";
import { NUTRITION_DISCLAIMER } from "@/lib/nutrition";
import { preferenceAnswers, type PreferenceInput } from "@/lib/nutrition-preferences";
import { errorAction, readMealPlan, type ErrorAction, type PlanResponse, type PlanSuccess } from "@/lib/meal-plan";
import { MealPlanTable } from "./MealPlanTable";
import { downloadPlanPdf, downloadPlanViewPdf } from "@/lib/plan-pdf";
import { nextRequestId } from "@/lib/plan-request";
import type { Tables } from "@/integrations/supabase/types";

type Plan = Pick<Tables<'nutrition_plans'>, 'id' | 'preference_id' | 'review_status' | 'created_at' | 'updated_at' | 'plan_content' | 'source_references'>;
type PlanStatus = "idle" | "sending" | "ready" | "failed";

const PLAN_FALLBACK = "Your meal plan could not be created at that moment. Please try again.";

export function NutritionWorkspace({ saved, plans, onSave, onDelete, onGenerate, onRefresh, onSignIn }: { saved: Tables<'nutrition_preferences'> | null; plans: Plan[]; onSave: (input: PreferenceInput) => Promise<void>; onDelete: () => Promise<void>; onGenerate: (requestId: string) => Promise<PlanResponse>; onRefresh: () => Promise<void>; onSignIn?: () => void }) {
  const [tab, setTab] = useState<"preferences" | "plan" | "tracker">("preferences");
  const [data, setData] = useState<TrackerData>({ ...EMPTY_TRACKER, goal: saved?.hydration_goal ?? null, glass: saved?.glass_size_ml ?? 250 });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [reset, setReset] = useState(0);
  const [planStatus, setPlanStatus] = useState<PlanStatus>("idle");
  const [failure, setFailure] = useState<{ action: ErrorAction; message: string } | null>(null);
  const [latest, setLatest] = useState<PlanSuccess | null>(null);
  const requestId = useRef<string | null>(null);

  const generate = async (retry = false) => {
    if (!saved) { setTab("preferences"); return; }
    setPlanStatus("sending"); setFailure(null);
    requestId.current = nextRequestId(requestId.current, retry);
    let result: PlanResponse;
    try { result = await onGenerate(requestId.current); }
    catch { result = { ok: false, error_code: "unknown", message: PLAN_FALLBACK }; }
    if (result.ok) { setLatest(result); setPlanStatus("ready"); void onRefresh(); return; }
    const action = errorAction(result.error_code);
    if (action === "account") console.error("Meal plan account check failed:", result.error_code);
    if (action === "questionnaire") setTab("preferences");
    setFailure({ action, message: action === "signin" ? "Your sign-in has expired. Please sign in again." : action === "account" ? "Something went wrong with your account." : action === "questionnaire" ? "Please complete your food preferences first." : (result.message || PLAN_FALLBACK) });
    setPlanStatus("failed");
  };

  return <>
    <header className="mb-8 space-y-4 border-b border-border pb-6"><div className="flex items-center gap-2 text-sm font-semibold text-teal"><Utensils className="h-5 w-5" />Nutrition Planner</div><h1 className="max-w-3xl text-3xl font-semibold md:text-4xl">Eat Well. Feel Better. Your Food Journey, Your Way.</h1><p className="max-w-2xl text-muted-foreground">Discover practical food choices that fit your preferences and lifestyle.</p></header>
    <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Nutrition views"><Button variant={tab === "preferences" ? "default" : "outline"} aria-pressed={tab === "preferences"} onClick={() => setTab("preferences")}><ClipboardList className="h-4 w-4" />Preferences</Button><Button variant={tab === "plan" ? "default" : "outline"} aria-pressed={tab === "plan"} onClick={() => setTab("plan")}><CalendarDays className="h-4 w-4" />Plan history</Button><Button variant={tab === "tracker" ? "default" : "outline"} aria-pressed={tab === "tracker"} onClick={() => setTab("tracker")}><Utensils className="h-4 w-4" />Food & water</Button></div>
    <div hidden={tab !== "preferences"}><DietQuestionnaire key={reset} saved={saved ? preferenceAnswers(saved) : null} onSave={async input => { await onSave(input); setData(d => ({ ...d, goal: input.hydration_goal, glass: input.glass_size_ml ?? 250 })); }} />{saved && <section className="mt-8 space-y-3 border-t border-border pt-5"><p className="text-xs text-muted-foreground">Last saved: {new Date(saved.updated_at).toLocaleString()}</p>{!confirmDelete ? <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" />Delete saved preferences</Button> : <><p className="text-sm">Delete your saved preferences? Previous plan history will be retained.</p><div className="flex flex-wrap gap-3"><Button variant="destructive" disabled={deleting} onClick={async () => { setDeleting(true); setError(""); try { await onDelete(); setReset(v => v + 1); setConfirmDelete(false); } catch { setError("Your preferences could not be deleted. Please try again."); } finally { setDeleting(false); } }}>{deleting ? "Deleting…" : "Confirm deletion"}</Button><Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</Button></div></>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</section>}</div>
    {tab === "plan" && <section className="space-y-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2"><h2 className="text-2xl font-semibold">Your 7-day meal plan</h2><p className="max-w-2xl text-muted-foreground">Plans are built from your saved preferences by your approved food data workflow. Nothing is invented here.</p></div>
        <Button disabled={planStatus === "sending"} onClick={() => void generate()}><Sparkles className="h-4 w-4" />{planStatus === "sending" ? "Creating your 7-day plan…" : "Generate plan"}</Button>
      </div>
      {!saved && <p className="text-sm text-muted-foreground">Save your food preferences first, then generate a plan.</p>}
      {planStatus === "sending" && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />Creating your 7-day plan…</p>}
      {failure && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">{failure.message}
        {failure.action === "retry" && <Button variant="link" className="h-auto p-0 text-sm" onClick={() => void generate(true)}>Try again</Button>}
        {failure.action === "signin" && onSignIn && <Button variant="link" className="h-auto p-0 text-sm" onClick={onSignIn}>Sign in again</Button>}
      </div>}
      {planStatus === "ready" && latest && <div className="space-y-3 rounded-2xl border border-border bg-secondary/40 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-sm text-teal">{latest.duplicate ? "This plan was already saved. Here it is again." : "Your new plan is ready."}</p><button type="button" onClick={() => void downloadPlanViewPdf(latest, { review_status: latest.review_status })} className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground">Download PDF</button></div><MealPlanTable view={latest} reviewStatus={latest.review_status} /></div>}
      <h3 className="pt-2 text-lg font-semibold">Saved plans</h3>
      {plans.length === 0 ? <p className="text-sm text-muted-foreground">No saved nutrition plans yet.</p> : <ul className="divide-y divide-border">{plans.map(plan =>
        <li key={plan.id} className="py-4"><details className="group"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3"><span className="font-medium">{new Date(plan.created_at).toLocaleString()}</span><span className="text-sm text-muted-foreground">{plan.review_status}{plan.preference_id === null ? " · Previous preferences removed" : ""}</span></summary><div className="mt-3 space-y-3 rounded-2xl border border-border bg-secondary/40 p-4"><div className="flex justify-end"><button type="button" onClick={() => void downloadPlanPdf(plan)} className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground">Download PDF</button></div><MealPlanTable view={readMealPlan(plan.plan_content)} reviewStatus={plan.review_status} /></div></details></li>)}</ul>}
      <Button variant="outline" onClick={() => setTab("preferences")}>{saved ? "Edit preferences" : "Complete preferences"}</Button>
    </section>}
    <div hidden={tab !== "tracker"}><p role="note" className="mb-6 border-l-4 border-sunshine bg-sunshine/10 px-4 py-3 text-sm">Food diary, water logs and daily tags are temporary for this visit. Your questionnaire preferences are saved separately to your account.</p><NutritionTracker key={`${saved?.id ?? "new"}-${reset}`} data={data} onChange={setData} meals={5} /></div>
    <p className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">{NUTRITION_DISCLAIMER}</p>
  </>;
}
