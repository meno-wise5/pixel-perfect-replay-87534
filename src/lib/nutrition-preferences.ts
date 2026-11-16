import { z } from 'zod';
import { ACTIVITY, ALLERGIES, CONDITIONS, DIETS } from './nutrition';
import type { Tables } from '@/integrations/supabase/types';

export const AGE_GROUPS = ['40–44', '45–49', '50–54', '55–59', '60+'] as const;
export const CUISINES = ['North Indian', 'South Indian', 'East Indian', 'West Indian', 'Central Indian', 'Northeast Indian'] as const;
export const NUTRITION_GOALS = ['Maintain weight', 'Lose weight gently', 'Gain weight', 'Bone health', 'Muscle health', 'Heart health', 'Digestive health'] as const;
export const INDIAN_STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'] as const;
const text = z.string().trim().max(500);
const foods = z.array(z.string().trim().min(1).max(100)).max(50).transform(values => [...new Set(values)]);
const optionalNumber = (min: number, max: number, integer = false) => {
  const number = integer ? z.number().int().min(min).max(max) : z.number().min(min).max(max);
  return z.preprocess(value => value === '' || value === null || value === undefined ? null : typeof value === 'string' ? Number(value) : value, number.nullable());
};
const selections = (options: readonly string[], min = 0) => z.array(z.string().refine(value => options.includes(value), 'Choose a listed option.')).min(min, 'Choose at least one option.').max(options.length).refine(values => new Set(values).size === values.length, 'Remove duplicate choices.');
export const preferenceShape = {
  age_group: z.union([z.enum(AGE_GROUPS), z.literal('')]).nullable(),
  age: optionalNumber(18, 90, true), height_cm: optionalNumber(120, 210), weight_kg: optionalNumber(30, 250),
  country: z.string().trim().min(1).max(100), state: z.string().trim().max(100),
  // Region_Map has not been supplied: never accept a guessed or client-provided mapping.
  region: z.literal(''),
  diet_type: z.enum(DIETS), diet_other: text,
  cuisine_regions: selections(CUISINES, 1),
  favourite_foods: foods, disliked_foods: foods,
  allergies: selections(ALLERGIES), allergy_other: text,
  health_conditions: selections(CONDITIONS), health_other: text,
  health_information_consent: z.boolean(),
  activity_level: z.enum(['sedentary', 'light', 'moderate', 'very_active']),
  meals_per_day: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  max_prep_time_min: z.preprocess(v => typeof v === 'string' ? Number(v) : v, z.number().int().positive().max(2147483647)),
  budget_band: z.enum(['Low', 'Medium']),
  nutrition_goals: selections(NUTRITION_GOALS, 1),
  hydration_goal: optionalNumber(1, 2147483647, true), glass_size_ml: optionalNumber(1, 5000, true).refine(v => v !== null, 'Enter a glass size.'),
};
export const nutritionPreferenceSchema = z.object(preferenceShape).strict().superRefine((a, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
  if (a.country === 'India' && !INDIAN_STATES.some(state => state === a.state)) issue('state', 'Choose an Indian state or union territory.');
  if (a.diet_type === 'Other' && !a.diet_other) issue('diet_other', 'Describe your diet.');
  if (a.allergies.includes('Other') && !a.allergy_other) issue('allergy_other', 'Describe the foods you need to avoid.');
  if (a.allergies.includes('None') && a.allergies.length > 1) issue('allergies', 'Choose None or your restrictions, not both.');
  if (!a.health_information_consent && (a.health_conditions.length > 0 || a.health_other !== '')) issue('health_information_consent', 'Consent is required to save health information, or skip disclosure.');
  if (a.health_conditions.includes('Other condition') && !a.health_other) issue('health_other', 'Describe your other dietary requirement.');
  if (a.health_conditions.some(v => v === 'None' || v === 'Prefer not to say') && a.health_conditions.length > 1) issue('health_conditions', 'Choose one disclosure option or the relevant conditions.');
});
export type PreferenceInput = z.infer<typeof nutritionPreferenceSchema>;
export type PreferenceAnswers = Omit<PreferenceInput, 'age' | 'height_cm' | 'weight_kg' | 'max_prep_time_min' | 'hydration_goal' | 'glass_size_ml'> & {
  age: string; height_cm: string; weight_kg: string; max_prep_time_min: string; hydration_goal: string; glass_size_ml: string;
};
export const EMPTY_PREFERENCES: PreferenceAnswers = {
  age_group: '', age: '', height_cm: '', weight_kg: '', country: 'India', state: '', region: '',
  diet_type: 'Vegetarian', diet_other: '', cuisine_regions: [], favourite_foods: [], disliked_foods: [],
  allergies: [], allergy_other: '', health_conditions: [], health_other: '', health_information_consent: false,
  activity_level: 'sedentary', meals_per_day: 3, max_prep_time_min: '', budget_band: 'Low', nutrition_goals: [], hydration_goal: '', glass_size_ml: '250',
};
export const STEP_FIELDS = [
  ['age_group', 'age', 'height_cm', 'weight_kg', 'country', 'state', 'region'],
  ['diet_type', 'diet_other', 'cuisine_regions', 'favourite_foods', 'disliked_foods'],
  ['allergies', 'allergy_other', 'health_conditions', 'health_other', 'health_information_consent'],
  ['activity_level', 'meals_per_day', 'max_prep_time_min', 'budget_band'],
  ['nutrition_goals', 'hydration_goal', 'glass_size_ml'],
] as const;
export function validatePreferenceStep(answers: PreferenceAnswers, step: number) {
  const parsed = nutritionPreferenceSchema.safeParse(answers);
  if (parsed.success) return null;
  return parsed.error.issues.find(issue => STEP_FIELDS[step]?.some(field => field === issue.path[0]))?.message ?? null;
}
export function preferenceAnswers(row: Tables<'nutrition_preferences'>): PreferenceAnswers {
  const { id: _id, user_id: _userId, created_at: _created, updated_at: _updated, ...fields } = row;
  return { ...fields, age_group: AGE_GROUPS.find(group => group === fields.age_group) ?? '', region: '',
    diet_type: DIETS.find(diet => diet === fields.diet_type) ?? 'Other',
    activity_level: ACTIVITY.find(level => level.value === fields.activity_level)?.value ?? 'sedentary',
    meals_per_day: fields.meals_per_day === 4 || fields.meals_per_day === 5 ? fields.meals_per_day : 3,
    budget_band: fields.budget_band === 'Medium' ? 'Medium' : 'Low',
    age: fields.age?.toString() ?? '', height_cm: fields.height_cm?.toString() ?? '', weight_kg: fields.weight_kg?.toString() ?? '',
    max_prep_time_min: String(fields.max_prep_time_min), hydration_goal: fields.hydration_goal?.toString() ?? '', glass_size_ml: String(fields.glass_size_ml) };
}