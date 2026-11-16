import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Pencil, Save } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { ACTIVITY, ALLERGIES, CONDITIONS, DIETS, DIET_SYMPTOMS, EMPTY_ANSWERS, GOALS, REGIONS, STAGES, toggleChoice, validateDietStep, type Answers } from "@/lib/nutrition";

const STEPS = ["About you", "Stage & symptoms", "Food preferences", "Health", "Goals & lifestyle", "Review"];
export function Choices({ label, options, value, onChange, multiple = false }: { label: string; options: readonly string[]; value: string | string[]; onChange: (value: string[]) => void; multiple?: boolean }) {
  const selected = Array.isArray(value) ? value : [value];
  return <fieldset className="space-y-3"><legend className="text-sm font-semibold">{label}</legend><div className="flex flex-wrap gap-2">{options.map((option) => <Button key={option} type="button" variant={selected.includes(option) ? "default" : "outline"} aria-pressed={selected.includes(option)} className="h-auto whitespace-normal text-left" onClick={() => onChange(multiple ? toggleChoice(selected, option) : [option])}>{selected.includes(option) && <Check className="h-3 w-3 shrink-0" />}{option}</Button>)}</div></fieldset>;
}
export function DietQuestionnaire({ saved, onSave }: { saved: Answers | null; onSave: (a: Answers) => void }) {
  const [answers, setAnswers] = useState<Answers>(saved ?? EMPTY_ANSWERS);
  const [step, setStep] = useState(saved ? 5 : 0);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  function update<K extends keyof Answers>(key: K, value: Answers[K]) { setAnswers((a) => ({ ...a, [key]: value })); setDone(false); }
  const field = (key: keyof Answers, label: string, type = "text", note?: string) => <div className="space-y-2"><Label htmlFor={`diet-${key}`}>{label}</Label><Input id={`diet-${key}`} type={type} min={type === "number" ? 1 : undefined} value={String(answers[key])} onChange={(e) => update(key, e.target.value)} />{note && <p className="text-xs text-muted-foreground">{note}</p>}</div>;
  const choices = (key: keyof Answers, label: string, options: readonly string[], multi = false) => <Choices label={label} options={options} value={answers[key] as string | string[]} multiple={multi} onChange={(v) => update(key, multi ? v : v[0] ?? "")} />;
  function continueStep() { const issue = validateDietStep(answers, step); setError(issue ?? ""); if (!issue) setStep((s) => s + 1); }
  function save() {
    for (let i = 0; i < 5; i++) { const issue = validateDietStep(answers, i); if (issue) { setStep(i); setError(issue); return; } }
    onSave(answers); setDone(true); setError("");
  }
  return <section aria-label="Diet preferences" className="space-y-6">
    <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{STEPS[step]}</h2><span className="text-sm text-muted-foreground">{step + 1} of 6</span></div>
    <progress aria-label="Questionnaire progress" max={6} value={step + 1} className="h-2 w-full accent-primary" />
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (step < 5) continueStep(); else save(); }} noValidate>
      {step === 0 && <><div className="grid gap-4 sm:grid-cols-3">{field("age", "Age (years, optional)", "number")}{field("height_cm", "Height (cm, optional)", "number")}{field("weight_kg", "Weight (kg, optional)", "number")}</div><p className="text-sm text-muted-foreground">Used only to size your portions. Optional but recommended; if skipped, standard portions are shown when your plan is ready.</p><div className="grid gap-4 sm:grid-cols-2">{field("country", "Country")}{field("state", "State")}</div>{choices("region", "Region", REGIONS)}</>}
      {step === 1 && <>{choices("menopause_stage", "Menopause stage", STAGES)}<p className="text-sm text-muted-foreground">MenoWise does not diagnose your stage.</p>{choices("menopause_symptoms", "Current symptoms", DIET_SYMPTOMS, true)}{field("symptom_trigger_foods", "Foods or drinks you notice make your symptoms worse (optional)")}</>}
      {step === 2 && <>{choices("diet_type", "Diet type", DIETS)}{answers.diet_type === "Other" && field("diet_other", "Describe your diet")}{choices("cuisine_regions", "Regional cuisine preferences", REGIONS, true)}{field("favourite_foods", "Favourite foods (optional)")}{field("disliked_foods", "Disliked foods (optional)")}{choices("allergies", "Allergies and intolerances", ALLERGIES, true)}{answers.allergies.includes("Other") && field("allergy_other", "Other allergies or intolerances")}</>}
      {step === 3 && <>{choices("health_conditions", "Health", CONDITIONS, true)}<p className="text-sm text-muted-foreground">Some choices mean a dietitian should review your plan before we size your portions.</p>{answers.health_conditions.includes("Other condition") && <div className="space-y-2"><Label htmlFor="diet-health-other">Other condition</Label><Textarea id="diet-health-other" value={answers.health_other} onChange={(e) => update("health_other", e.target.value)} /></div>}</>}
      {step === 4 && <>{choices("nutrition_goals", "Nutrition goals", GOALS, true)}<Choices label="Activity level" options={ACTIVITY.map((a) => a.label)} value={ACTIVITY.find((a) => a.value === answers.activity_level)?.label ?? ""} onChange={(v) => update("activity_level", ACTIVITY.find((a) => a.label === v[0])?.value ?? "")} /><Choices label="Meals per day" options={["3 · Breakfast, lunch, dinner", "4 · Adds an evening snack", "5 · Adds a mid-morning snack"]} value={`${answers.meals_per_day} · ${answers.meals_per_day === 3 ? "Breakfast, lunch, dinner" : answers.meals_per_day === 4 ? "Adds an evening snack" : "Adds a mid-morning snack"}`} onChange={(v) => update("meals_per_day", Number(v[0]?.slice(0, 1)))} />{field("max_prep_time_min", "Maximum cooking time per meal (minutes)", "number")}{choices("budget_band", "Food budget", ["Low", "Medium"])}{choices("budget_period", "Budget period", ["daily", "weekly"])}</>}
      {step === 5 && <div className="divide-y divide-border">{[
        ["About you", `${answers.age || "Age not provided"}${answers.height_cm ? ` · ${answers.height_cm} cm` : ""}${answers.weight_kg ? ` · ${answers.weight_kg} kg` : ""}; ${answers.country}, ${answers.state}, ${answers.region}`],
        ["Stage & symptoms", `${answers.menopause_stage}; ${answers.menopause_symptoms.join(", ")}; noticed foods: ${answers.symptom_trigger_foods || "Not provided"}`],
        ["Food preferences", `${answers.diet_type}${answers.diet_other ? `: ${answers.diet_other}` : ""}; ${answers.cuisine_regions.join(", ")}; favourites: ${answers.favourite_foods || "Not provided"}; dislikes: ${answers.disliked_foods || "Not provided"}; allergies: ${answers.allergies.join(", ")} ${answers.allergy_other}`],
        ["Health", `${answers.health_conditions.join(", ")} ${answers.health_other}`],
        ["Goals & lifestyle", `${answers.nutrition_goals.join(", ")}; ${ACTIVITY.find((a) => a.value === answers.activity_level)?.label ?? ""}; ${answers.meals_per_day} meals; ${answers.max_prep_time_min} minutes; ${answers.budget_band} ${answers.budget_period} budget`],
      ].map(([label, detail], i) => <div key={label} className="flex items-start justify-between gap-3 py-4"><div className="min-w-0"><h3 className="font-medium">{label}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{detail}</p></div><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${label}`} title={`Edit ${label}`} onClick={() => { setStep(i); setError(""); }}><Pencil className="h-4 w-4" /></Button></div>)}</div>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-3">{step > 0 && <Button type="button" variant="outline" onClick={() => { setStep((s) => s - 1); setError(""); }}><ArrowLeft className="h-4 w-4" />Back</Button>}{step < 5 ? <Button type="submit">Continue<ArrowRight className="h-4 w-4" /></Button> : <Button type="submit"><Save className="h-4 w-4" />{done ? "Preferences kept for this visit" : "Keep preferences for this visit"}</Button>}</div>
      {done && <p role="status" className="text-sm text-muted-foreground">Your answers are ready. Meal generation is awaiting the n8n connection.</p>}
    </form>
  </section>;
}