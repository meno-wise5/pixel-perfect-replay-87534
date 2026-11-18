import { describe, expect, it } from 'vitest';
import { EMPTY_PREFERENCES, nutritionPreferenceSchema, validatePreferenceStep } from './nutrition-preferences';
export const validPreferences = { ...EMPTY_PREFERENCES, state: 'Kerala', cuisine_regions: ['South Indian'], max_prep_time_min: '30', nutrition_goals: ['Bone health'] };
describe('nutrition preference validation', () => {
  it('allows optional age, height and weight and no universal water goal', () => {
    expect(nutritionPreferenceSchema.parse(validPreferences)).toMatchObject({ age: null, height_cm: null, weight_kg: null, hydration_goal: null, glass_size_ml: 250 });
  });
  it('accepts exact age from 18 to 90 only', () => {
    for (const age of [18, 90]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, age }).success).toBe(true);
    for (const age of [17, 91, 45.5]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, age }).success).toBe(false);
  });
  it('accepts height from 120 to 210 cm only', () => {
    for (const height_cm of [120, 210]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, height_cm }).success).toBe(true);
    for (const height_cm of [119, 211]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, height_cm }).success).toBe(false);
  });
  it('accepts weight from 30 to 250 kg only', () => {
    for (const weight_kg of [30, 250]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, weight_kg }).success).toBe(true);
    for (const weight_kg of [29, 251]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, weight_kg }).success).toBe(false);
  });
  it('requires consent for any saved health information', () => {
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, health_conditions: ['Diabetes'] }).success).toBe(false);
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, health_other: 'A requirement' }).success).toBe(false);
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, health_conditions: ['Diabetes'], health_information_consent: true }).success).toBe(true);
  });
  it('stores multiple favourite and disliked foods as arrays', () => {
    expect(nutritionPreferenceSchema.parse({ ...validPreferences, favourite_foods: [' Idli ', 'Dosa'], disliked_foods: ['Okra', 'Bitter gourd'] })).toMatchObject({ favourite_foods: ['Idli', 'Dosa'], disliked_foods: ['Okra', 'Bitter gourd'] });
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, favourite_foods: 'Idli,Dosa' }).success).toBe(false);
  });
  it('defaults to five meals without requiring removed lifestyle or goal answers', () => {
    expect(EMPTY_PREFERENCES.meals_per_day).toBe(5);
    expect(nutritionPreferenceSchema.parse({ ...EMPTY_PREFERENCES, state: 'Kerala', cuisine_regions: ['South Indian'] })).toMatchObject({ meals_per_day: 5, nutrition_goals: [] });
    expect(validatePreferenceStep(EMPTY_PREFERENCES, 3)).toBeNull();
  });
  it('allows only Diabetes, Thyroid and hypertension as health choices', () => {
    for (const condition of ['Diabetes', 'Thyroid', 'hypertension']) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, health_conditions: [condition], health_information_consent: true }).success).toBe(true);
    for (const condition of ['Heart disease', 'Other condition', 'None', 'High cholesterol']) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, health_conditions: [condition], health_information_consent: true }).success).toBe(false);
  });
  it('accepts only 3, 4 or 5 meals', () => {
    for (const meals_per_day of [3, 4, 5]) expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, meals_per_day }).success).toBe(true);
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, meals_per_day: 6 }).success).toBe(false);
  });
  it('requires descriptions for Other diet and allergy choices', () => {
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, diet_type: 'Other' }).success).toBe(false);
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, allergies: ['Other'] }).success).toBe(false);
  });
  it('rejects forged user IDs and unverified regions', () => {
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, user_id: 'someone-else' }).success).toBe(false);
    expect(nutritionPreferenceSchema.safeParse({ ...validPreferences, region: 'South' }).success).toBe(false);
  });
  it('keeps four-step validation independent of later unanswered steps', () => {
    expect(validatePreferenceStep({ ...EMPTY_PREFERENCES, state: 'Kerala' }, 0)).toBeNull();
    expect(validatePreferenceStep(EMPTY_PREFERENCES, 1)).not.toBeNull();
  });
});