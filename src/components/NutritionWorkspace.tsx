import { useEffect, useRef, useState } from "react";
import { CalendarDays, ClipboardList, Loader2, Sparkles, Trash2, Utensils } from "lucide-react";
import { Button } from "./ui/button";
import { DietQuestionnaire } from "./DietQuestionnaire";
import { EMPTY_TRACKER, NutritionTracker, type TrackerData } from "./NutritionTracker";
import { NUTRITION_DISCLAIMER } from "@/lib/nutrition";
import { preferenceAnswers, type PreferenceInput } from "@/lib/nutrition-preferences";
import { planTable, sourceLines } from "@/lib/plan-content";
import { downloadPlanPdf } from "@/lib/plan-pdf";
import { nextRequestId, planRequestId } from "@/lib/plan-request";
import type { Tables } from "@/integrations/supabase/types";

type Plan = Pick<Tables<'nutrition_plans'>, 'id' | 'preference_id' | 'review_status' | 'created_at' | 'updated_at' | 'plan_content' | 'source_references'>;
type PlanStatus = "idle" | "sending" | "waiting" | "ready" | "failed" | "timeout";
export type GenerateResult = { ok: boolean; message?: string };

const PLAN_FALLBACK = "Your meal plan could not be generated at that moment. Please try again.";

export function NutritionWorkspace({ saved, plans, onSave, onDelete, onGenerate, onRefresh, planPollMs = 4000 }: { saved: Tables<'nutrition_preferences'> | null; plans: Plan[]; onSave: (input: PreferenceInput) => Promise<void>; onDelete: () => Promise<void>; onGenerate: (requestId: string) => Promise<GenerateResult>; onRefresh: () => Promise<void>; planPollMs?: number }) {
  const [tab, setTab] = useState<"preferences" | "plan" | "tracker">("preferences");
  const [data, setData] = useState<TrackerData>({ ...EMPTY_TRACKER, goal: saved?.hydration_goal ?? null, glass: saved?.glass_size_ml ?? 250 });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [reset, setReset] = useState(0);
  const [planStatus, setPlanStatus] = useState<PlanStatus>("idle");
  const [planMessage, setPlanMessage] = useState("");
  const requestId = useRef<string | null>(null);
  const deadline = useRef(0);
  const plansRef = useRef(plans);
  plansRef.current = plans;
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;

  const generate = async (retry = false) => {
    setPlanStatus("sending"); setPlanMessage("");
    requestId.current = nextRequestId(requestId.current, retry);
    deadline.current = Date.now() + 180_000;
    const result = await onGenerate(requestId.current);
    if (result.ok) setPlanStatus("waiting");
    else { setPlanStatus("failed"); setPlanMessage(result.message ?? PLAN_FALLBACK); }
  };

  useEffect(() => {
    if (planStatus !== "waiting") return;
    const settled = () => {
      if (plansRef.current.some(plan => planRequestId(plan.plan_content) === requestId.current)) { setPlanStatus("ready"); setPlanMessage(""); return true; }
      if (Date.now() > deadline.current) { setPlanStatus("timeout"); return true; }
      return false;
    };
    if (settled()) return;
    // The tick keeps running on its own: a refresh that returns the same plans does not re-render us.
    const id = setInterval(() => { if (!settled()) void refreshRef.current(); }, planPollMs);
    return () => clearInterval(id);
  }, [planStatus]);

  return <>
    <header className="mb-8 space-y-4 border-b border-border pb-6"><div className="flex items-center gap-2 text-sm font-semibold text-teal"><Utensils className="h-5 w-5" />Nutrition Planner</div><h1 className="max-w-3xl text-3xl font-semibold md:text-4xl">Eat Well. Feel Better. Your Food Journey, Your Way.</h1><p className="max-w-2xl text-muted-foreground">Discover practical food choices that fit your preferences, lifestyle and nutritional goals.</p></header>
    <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Nutrition views"><Button variant={tab === "preferences" ? "default" : "outline"} aria-pressed={tab === "preferences"} onClick={() => setTab("preferences")}><ClipboardList className="h-4 w-4" />Preferences</Button><Button variant={tab === "plan" ? "default" : "outline"} aria-pressed={tab === "plan"} onClick={() => setTab("plan")}><CalendarDays className="h-4 w-4" />Plan history</Button><Button variant={tab === "tracker" ? "default" : "outline"} aria-pressed={tab === "tracker"} onClick={() => setTab("tracker")}><Utensils className="h-4 w-4" />Food & water</Button></div>
    <div hidden={tab !== "preferences"}><DietQuestionnaire key={reset} saved={saved ? preferenceAnswers(saved) : null} onSave={async input => { await onSave(input); setData(d => ({ ...d, goal: input.hydration_goal, glass: input.glass_size_ml ?? 250 })); }} />{saved && <section className="mt-8 space-y-3 border-t border-border pt-5"><p className="text-xs text-muted-foreground">Last saved: {new Date(saved.updated_at).toLocaleString()}</p>{!confirmDelete ? <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" />Delete saved preferences</Button> : <><p className="text-sm">Delete your saved preferences? Previous plan history will be retained.</p><div className="flex flex-wrap gap-3"><Button variant="destructive" disabled={deleting} onClick={async () => { setDeleting(true); setError(""); try { await onDelete(); setReset(v => v + 1); setConfirmDelete(false); } catch { setError("Your preferences could not be deleted. Please try again."); } finally { setDeleting(false); } }}>{deleting ? "Deleting…" : "Confirm deletion"}</Button><Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</Button></div></>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</section>}</div>
    {tab === "plan" && <section className="space-y-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2"><h2 className="text-2xl font-semibold">Your nutrition plan history</h2><p className="max-w-2xl text-muted-foreground">Plans are built from your saved preferences by your approved food data workflow. Nothing is invented here.</p></div>
        <Button disabled={!saved || planStatus === "sending" || planStatus === "waiting"} onClick={() => void generate()}><Sparkles className="h-4 w-4" />{planStatus === "sending" ? "Sending your request…" : planStatus === "waiting" ? "Waiting for your plan…" : "Generate plan"}</Button>
      </div>
      {!saved && <p className="text-sm text-muted-foreground">Save your food preferences first, then generate a plan.</p>}
      {planStatus === "waiting" && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />Your plan is on its way. This page updates itself when it arrives.</p>}
      {planStatus === "ready" && <p role="status" className="text-sm text-teal">Your new plan is here. Open it below to read it.</p>}
      {planStatus === "failed" && <p role="alert" className="text-sm text-destructive">{planMessage} <Button variant="link" className="h-auto p-0 text-sm" onClick={() => void generate(true)}>Try again</Button></p>}
      {planStatus === "timeout" && <p role="status" className="text-sm text-muted-foreground">Your request was sent, but no plan has arrived yet. <Button variant="link" className="h-auto p-0 text-sm" onClick={() => { deadline.current = Date.now() + 180_000; setPlanStatus("waiting"); }}>Check again</Button></p>}
      {plans.length === 0 ? <p className="text-sm text-muted-foreground">No saved nutrition plans yet.</p> : <ul className="divide-y divide-border">{plans.map(plan => {
        const table = planTable(plan.plan_content);
        const sources = sourceLines(plan.source_references);
        return <li key={plan.id} className="py-4"><details className="group"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3"><span className="font-medium">{new Date(plan.created_at).toLocaleString()}</span><span className="text-sm text-muted-foreground">{plan.review_status}{plan.preference_id === null ? " · Previous preferences removed" : ""}</span></summary><div className="mt-3 space-y-1 rounded-2xl border border-border bg-secondary/40 p-4"><div className="flex justify-end"><button type="button" onClick={() => void downloadPlanPdf(plan)} className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground">Download PDF</button></div>{table.rows.length === 0 ? <p className="text-sm text-muted-foreground">This plan has no readable content yet.</p> : <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr>{table.columns.map((c) => <th key={c} className="border-b border-border px-2 py-2 font-semibold">{c}</th>)}</tr></thead><tbody>{table.rows.map((r, i) => <tr key={i} className="align-top">{r.map((cell, j) => <td key={j} className="border-b border-border px-2 py-2 text-muted-foreground">{cell}</td>)}</tr>)}</tbody></table></div>}{sources.length > 0 && <div className="mt-3 space-y-1 border-t border-border pt-3"><p className="text-xs font-semibold">Sources</p>{sources.map((source, index) => <p key={index} className="text-xs text-muted-foreground">{source}</p>)}</div>}</div></details></li>;
      })}</ul>}
      <Button variant="outline" onClick={() => setTab("preferences")}>{saved ? "Edit preferences" : "Complete preferences"}</Button>
    </section>}
    <div hidden={tab !== "tracker"}><p role="note" className="mb-6 border-l-4 border-sunshine bg-sunshine/10 px-4 py-3 text-sm">Food diary, water logs and daily tags are temporary for this visit. Your questionnaire preferences are saved separately to your account.</p><NutritionTracker key={`${saved?.id ?? "new"}-${reset}`} data={data} onChange={setData} meals={saved?.meals_per_day ?? 3} /></div>
    <p className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">{NUTRITION_DISCLAIMER}</p>
  </>;
}
