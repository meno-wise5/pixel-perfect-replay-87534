import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Save, ShieldCheck, Leaf, Heart, User, CookingPot } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { ALLERGIES, CONDITIONS, DIETS, MEAL_SLOTS, toggleChoice } from "@/lib/nutrition";
import { AGE_GROUPS, CUISINES, EMPTY_PREFERENCES, INDIAN_STATES, nutritionPreferenceSchema, STEP_FIELDS, validatePreferenceStep, type PreferenceAnswers, type PreferenceInput } from "@/lib/nutrition-preferences";

const STEPS = ["About you", "Your food preferences", "Your dietary needs", "Your lifestyle"];
const ICONS = [User, Leaf, Heart, CookingPot];
export function Choices({ label, options, value, onChange, multiple = false }: { label: string; options: readonly string[]; value: string | string[]; onChange: (value: string[]) => void; multiple?: boolean }) {
  const selected = Array.isArray(value) ? value : [value];
  return <fieldset className="space-y-3"><legend className="text-sm font-semibold">{label}</legend><div className="flex flex-wrap gap-2">{options.map((option) => <Button key={option} type="button" variant={selected.includes(option) ? "default" : "outline"} aria-pressed={selected.includes(option)} className="h-auto whitespace-normal text-left" onClick={() => onChange(multiple ? toggleChoice(selected, option) : [option])}>{selected.includes(option) && <Check className="h-3 w-3 shrink-0" />}{option}</Button>)}</div></fieldset>;
}
export function DietQuestionnaire({ saved, onSave }: { saved: PreferenceAnswers | null; onSave: (input: PreferenceInput) => Promise<void> }) {
  const [answers, setAnswers] = useState<PreferenceAnswers>({ ...(saved ?? EMPTY_PREFERENCES), meals_per_day: 5, health_conditions: (saved?.health_conditions ?? []).filter(condition => CONDITIONS.some(option => option === condition)), health_other: "" });
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLElement>(null);
  function update<K extends keyof PreferenceAnswers>(key: K, value: PreferenceAnswers[K]) { setAnswers(a => ({ ...a, [key]: value })); setDone(false); }
  function go(next: number) { setStep(next); setError(""); top.current?.scrollIntoView({ block: "start", behavior: "instant" }); }
  const field = (key: "age" | "height_cm" | "weight_kg" | "diet_other" | "allergy_other" | "health_other" | "max_prep_time_min" | "hydration_goal" | "glass_size_ml" | "country", label: string, numeric = false, min?: number, max?: number) => <div className="space-y-2"><Label htmlFor={`diet-${key}`}>{label}</Label><Input id={`diet-${key}`} type={numeric ? "number" : "text"} min={min} max={max} step={key === "height_cm" || key === "weight_kg" ? "any" : 1} maxLength={numeric ? undefined : 500} value={answers[key]} onChange={e => update(key, e.target.value)} /></div>;
  const choices = (key: "age_group" | "diet_type" | "cuisine_regions" | "allergies" | "health_conditions", label: string, options: readonly string[], multiple = false) => <Choices label={label} options={options} value={answers[key] ?? ""} multiple={multiple} onChange={values => {
    if (key === "diet_type") setAnswers(a => ({ ...a, diet_type: DIETS.find(d => d === values[0]) ?? "Vegetarian", diet_other: values[0] === "Other" ? a.diet_other : "" }));
    else if (key === "allergies") setAnswers(a => ({ ...a, allergies: values, allergy_other: values.includes("Other") ? a.allergy_other : "" }));
    else if (key === "health_conditions") setAnswers(a => ({ ...a, health_conditions: values, health_other: values.includes("Other condition") ? a.health_other : "" }));
    else if (key === "age_group") update(key, AGE_GROUPS.find(g => g === values[0]) ?? "");
    else update(key, values);
    setDone(false);
  }} />;
  async function submit() {
    if (step < STEPS.length - 1) { const issue = validatePreferenceStep(answers, step); if (issue) setError(issue); else go(step + 1); return; }
    const parsed = nutritionPreferenceSchema.safeParse(answers);
    if (!parsed.success) { const issue = parsed.error.issues[0]; const target = STEP_FIELDS.findIndex(fields => fields.some(field => field === issue?.path[0])); setStep(Math.max(0, target)); setError(issue?.message ?? "Please check your answers."); return; }
    setSaving(true); setError(""); setDone(false);
    try { await onSave(parsed.data); setDone(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Your preferences could not be saved. Please try again."); }
    finally { setSaving(false); }
  }
  const Icon = ICONS[step] ?? User;
  return <section ref={top} aria-label="Nutrition questionnaire" className="scroll-mt-24 space-y-6">
    <div className="flex items-start justify-between gap-3"><h2 className="flex items-center gap-3 text-xl font-semibold"><Icon className="h-6 w-6 shrink-0 text-teal" />{STEPS[step]}</h2><span className="shrink-0 text-sm text-muted-foreground">{step + 1} of {STEPS.length}</span></div>
    <progress aria-label="Questionnaire progress" max={STEPS.length} value={step + 1} className="h-2 w-full accent-primary" />
    <form onSubmit={e => { e.preventDefault(); void submit(); }} noValidate className="space-y-6">
    <fieldset disabled={saving} className="space-y-6">
    {step === 0 && <>{choices("age_group", "Age group (optional)", AGE_GROUPS)}<div className="grid gap-4 sm:grid-cols-3">{field("age", "Exact age (optional)", true, 18, 90)}{field("height_cm", "Height (cm, optional)", true, 120, 210)}{field("weight_kg", "Weight (kg, optional)", true, 30, 250)}</div><p className="text-sm text-muted-foreground">Age and measurements may help assess whether personalised portions are appropriate later. You can skip them; no personal energy target is calculated now.</p><div className="space-y-2"><Label htmlFor="diet-supported-country">Country</Label><select id="diet-supported-country" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={answers.country === "India" ? "India" : "Other"} onChange={e => setAnswers(a => ({ ...a, country: e.target.value === "India" ? "India" : "", state: "", region: "" }))}><option value="India">India</option><option value="Other">Another country</option></select></div>{answers.country !== "India" ? <>{field("country", "Country name")}<p className="text-sm text-muted-foreground">Automatic regional meal planning is not currently supported outside India. You can still save your preferences.</p></> : <div className="space-y-2"><Label htmlFor="diet-state">State or union territory</Label><select id="diet-state" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={answers.state} onChange={e => update("state", e.target.value)}><option value="">Choose a state or union territory</option>{INDIAN_STATES.map(state => <option key={state}>{state}</option>)}</select></div>}</>}
    {step === 1 && <>{choices("diet_type", "Food preference", DIETS)}{answers.diet_type === "Other" && <>{field("diet_other", "Describe your diet")}<p className="text-sm text-muted-foreground">This preference will need review before automatic meal planning.</p></>}{choices("cuisine_regions", "Regional cuisine preferences", CUISINES, true)}</>}
    {step === 2 && <>{choices("allergies", "Are there any foods you need to avoid?", ALLERGIES, true)}{answers.allergies.includes("Other") && field("allergy_other", "Other allergies or restrictions")}<p className="text-sm text-muted-foreground">Declared allergies must exclude both dishes and ingredients in any future plan. Uncertain safety requires review.</p><div className="space-y-3 border-t border-border pt-5"><h3 className="font-semibold">Do you have any health conditions or dietary requirements that may affect your food choices?</h3><p className="text-sm text-muted-foreground">Sharing is optional. Health information is used only to assess whether automatic planning is appropriate; complex requirements may need professional review.</p><label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-primary" checked={answers.health_information_consent} onChange={e => { setAnswers(a => ({ ...a, health_information_consent: e.target.checked, health_conditions: e.target.checked ? a.health_conditions : [], health_other: e.target.checked ? a.health_other : "" })); setDone(false); }} />I consent to saving my health information privately for nutrition planning.</label><Button type="button" variant="outline" onClick={() => { setAnswers(a => ({ ...a, health_information_consent: false, health_conditions: [], health_other: "" })); setDone(false); }}>Skip health disclosure</Button>{answers.health_information_consent && <>{choices("health_conditions", "Health conditions or dietary requirements", CONDITIONS, true)}</>}<p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" />Only your account can access these saved preferences.</p></div></>}
    {step === 3 && <><div className="space-y-3"><h3 className="font-semibold">Daily meal structure</h3><ol className="list-inside list-decimal space-y-2 text-sm">{MEAL_SLOTS.map(meal => <li key={meal}>{meal}</li>)}</ol></div><div className="space-y-4 border-t border-border pt-5"><h3 className="font-semibold">Optional hydration preference</h3><div className="grid gap-4 sm:grid-cols-2">{field("hydration_goal", "Your daily hydration goal (ml, optional)", true, 1)}{field("glass_size_ml", "Glass size (ml)", true, 1, 5000)}</div><p className="text-sm text-muted-foreground">Your own goal, not a recommended daily target. Hydration is not used to calculate meal plans.</p></div><details className="border-t border-border pt-4"><summary className="cursor-pointer font-semibold">Review your answers</summary><dl className="mt-4 space-y-3 text-sm">{[["About you", [answers.age_group, answers.age && `${answers.age} years`, answers.height_cm && `${answers.height_cm} cm`, answers.weight_kg && `${answers.weight_kg} kg`, answers.country, answers.state].filter(Boolean).join(" · ")], ["Food", `${answers.diet_type}; ${answers.cuisine_regions.join(", ")}`], ["Avoid", [...answers.allergies, answers.allergy_other].filter(Boolean).join(", ") || "None declared"], ["Health", answers.health_information_consent ? answers.health_conditions.join(", ") || "No conditions selected" : "Disclosure skipped"], ["Meals", MEAL_SLOTS.join(" · ")], ["Hydration", `${answers.hydration_goal || "No"} daily goal; ${answers.glass_size_ml} ml glass`]].map(([label, detail]) => <div key={label}><dt className="font-semibold">{label}</dt><dd className="break-words text-muted-foreground">{detail}</dd></div>)}</dl></details></>}
    </fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-3">{step > 0 && <Button type="button" disabled={saving} variant="outline" onClick={() => go(step - 1)}><ArrowLeft className="h-4 w-4" />Back</Button>}<Button type="submit" disabled={saving}>{step < STEPS.length - 1 ? <>Continue<ArrowRight className="h-4 w-4" /></> : <><Save className="h-4 w-4" />{saving ? "Saving…" : saved ? "Update preferences" : "Save preferences"}</>}</Button></div>
    {done && <p role="status" className="flex items-center gap-2 text-sm text-teal"><Check className="h-4 w-4" />Your preferences are saved to your account.</p>}
    </form>
  </section>;
}
