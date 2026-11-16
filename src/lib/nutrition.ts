import { z } from "zod";
import { isValid, parseISO } from "date-fns";
import { toLocalDateKey } from "./symptoms";

export const NUTRITION_DISCLAIMER = "MenoWise meal plans are general wellness guidance, not a substitute for professional medical advice or a registered dietitian.";
export const REGIONS = ["North", "South", "East", "West", "Central", "Northeast"] as const;
export const STAGES = ["Perimenopause", "Menopause", "Postmenopause", "Surgical menopause", "Not sure"] as const;
export const DIET_SYMPTOMS = ["Hot flashes", "Night sweats", "Sleep disturbances", "Mood changes or anxiety", "Brain fog", "Menstrual changes", "Low energy or fatigue", "Weight or appetite changes", "Genitourinary symptoms", "Joint or muscle changes", "None"] as const;
export const DIETS = ["Vegetarian", "Vegan", "Eggetarian", "Non-vegetarian", "Other"] as const;
export const ALLERGIES = ["Peanuts", "Legumes", "Wheat", "Milk", "Egg", "Fish", "Coconut", "Other", "None"] as const;
export const CONDITIONS = ["None", "Prefer not to say", "High blood pressure", "High cholesterol", "Thyroid condition", "Osteoporosis or osteopenia (diagnosed)", "Diabetes or prediabetes", "Heart disease", "Kidney disease", "Liver disease", "Cancer (current or past)", "Digestive condition (for example IBS, IBD, coeliac disease)", "Eating disorder history", "Blood-thinning medicine (for example warfarin)", "Pregnancy or breastfeeding", "Other condition"] as const;
export const GOALS = ["Maintain weight", "Lose weight gently", "Gain weight", "Bone health", "Muscle and joint support", "Heart and metabolic health", "Digestive comfort"] as const;
export const ACTIVITY = [{ value: "sedentary", label: "Mostly seated · little daily movement" }, { value: "light", label: "Light · some walking or gentle movement" }, { value: "moderate", label: "Moderate · regular active movement" }, { value: "very_active", label: "Very active · lots of daily movement" }] as const;
export type Answers = { age: string; height_cm: string; weight_kg: string; country: string; state: string; region: string; menopause_stage: string; menopause_symptoms: string[]; symptom_trigger_foods: string; diet_type: string; diet_other: string; cuisine_regions: string[]; favourite_foods: string; disliked_foods: string; allergies: string[]; allergy_other: string; health_conditions: string[]; health_other: string; nutrition_goals: string[]; activity_level: string; meals_per_day: number; max_prep_time_min: string; budget_band: string; budget_period: string };
export const EMPTY_ANSWERS: Answers = { age: "", height_cm: "", weight_kg: "", country: "India", state: "", region: "", menopause_stage: "", menopause_symptoms: [], symptom_trigger_foods: "", diet_type: "", diet_other: "", cuisine_regions: [], favourite_foods: "", disliked_foods: "", allergies: [], allergy_other: "", health_conditions: [], health_other: "", nutrition_goals: [], activity_level: "", meals_per_day: 3, max_prep_time_min: "", budget_band: "", budget_period: "daily" };

export function toggleChoice(values: string[], choice: string): string[] {
  if (values.includes(choice)) return values.filter((v) => v !== choice);
  if (choice === "None" || choice === "Prefer not to say") return [choice];
  return [...values.filter((v) => v !== "None" && v !== "Prefer not to say"), choice];
}
export function validateDietStep(a: Answers, step: number): string | null {
  if (step === 0) {
    if (!a.country.trim() || !a.state.trim() || !REGIONS.some((r) => r === a.region)) return "Please choose your country, state and region.";
    for (const [name, value, max] of [["Age", a.age, 120], ["Height", a.height_cm, 250], ["Weight", a.weight_kg, 500]] as const) {
      if (value && (!Number.isFinite(Number(value)) || Number(value) <= 0 || Number(value) > max || (name === "Age" && !Number.isInteger(Number(value))))) return `Please enter a valid ${name.toLowerCase()}.`;
    }
  }
  if (step === 1 && (!STAGES.some((s) => s === a.menopause_stage) || !a.menopause_symptoms.length)) return "Please choose your stage and symptoms, or None.";
  if (step === 2 && (!DIETS.some((d) => d === a.diet_type) || !a.allergies.length || !a.cuisine_regions.length)) return "Please choose your diet, cuisines and allergies, or None.";
  if (step === 2 && ((a.diet_type === "Other" && !a.diet_other.trim()) || (a.allergies.includes("Other") && !a.allergy_other.trim()))) return "Please describe your other diet or allergy choice.";
  if (step === 3 && (!a.health_conditions.length || (a.health_conditions.includes("Other condition") && !a.health_other.trim()))) return "Please choose a health option and describe any other condition.";
  if (step === 4 && (!a.nutrition_goals.length || !ACTIVITY.some((v) => v.value === a.activity_level) || ![3, 4, 5].includes(a.meals_per_day) || !Number.isInteger(Number(a.max_prep_time_min)) || Number(a.max_prep_time_min) <= 0 || !["Low", "Medium"].includes(a.budget_band))) return "Please complete your goals, activity, cooking time and budget.";
  return null;
}
export const MEAL_SLOTS = ["Breakfast", "Mid-morning snack", "Lunch", "Evening snack", "Dinner"] as const;
export function mealSlots(count: number) { return MEAL_SLOTS.filter((slot) => count === 5 || (slot !== "Mid-morning snack" && (count === 4 || slot !== "Evening snack"))); }
const recordDate = z.string().refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && isValid(parseISO(v)) && toLocalDateKey(parseISO(v)) === v && v <= toLocalDateKey(new Date()), "Choose today or an earlier valid date.");
export const foodInputSchema = z.object({ date: recordDate, slot: z.enum(MEAL_SLOTS), name: z.string().trim().min(1, "Enter a food name.").max(200), portion: z.string().trim().min(1, "Enter the portion you ate.").max(200), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a meal time."), notes: z.string().max(2000) });
export type FoodEntry = z.infer<typeof foodInputSchema> & { id: string };
export const waterInputSchema = z.object({ date: recordDate, ml: z.number().int().positive("Enter a positive whole-number quantity.").max(10000) });
export type WaterEntry = z.infer<typeof waterInputSchema> & { id: string };
export function waterSummary(entries: WaterEntry[], date: string, goal: number | null, glass: number) {
  const total = entries.filter((e) => e.date === date).reduce((sum, e) => sum + e.ml, 0);
  return { total, glasses: total / glass, remaining: goal === null ? null : Math.max(0, goal - total), progress: goal === null ? 0 : Math.min(100, total / goal * 100) };
}