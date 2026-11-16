import { describe, expect, it, vi } from 'vitest';
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  let validate = (input: unknown): unknown => input;
  const builder = { middleware: () => builder, inputValidator: (validator: typeof validate) => { validate = validator; return builder; }, handler: (handler: (args: unknown) => unknown) => (args: { data?: unknown; context: unknown }) => handler({ data: validate(args.data), context: args.context }) };
  return builder;
} }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
import { getNutritionPlans, getNutritionPreferences, saveNutritionPreferences, deleteNutritionPreferences } from './nutrition.functions';
import { EMPTY_PREFERENCES } from './nutrition-preferences';
const input = { ...EMPTY_PREFERENCES, state: 'Kerala', cuisine_regions: ['South Indian'], max_prep_time_min: '30', nutrition_goals: ['Bone health'], favourite_foods: ['Idli', 'Dosa'], disliked_foods: ['Okra'] };
const call = async (fn: unknown, args: unknown) => (fn as (args: unknown) => Promise<unknown>)(args);
describe('authenticated nutrition storage', () => {
  it('saves arrays using only the verified session owner', async () => {
    const upsert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: { id: 'saved' }, error: null }) }) }));
    await call(saveNutritionPreferences, { data: input, context: { userId: 'verified-owner', supabase: { from: () => ({ upsert }) } } });
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'verified-owner', favourite_foods: ['Idli', 'Dosa'], disliked_foods: ['Okra'], health_conditions: [], health_information_consent: false, age: null }), { onConflict: 'user_id' });
  });
  it('rejects forged owner fields before a database write', async () => {
    const from = vi.fn();
    await expect(call(saveNutritionPreferences, { data: { ...input, user_id: 'forged' }, context: { userId: 'owner', supabase: { from } } })).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();
  });
  it('retrieves preferences only for the current owner', async () => {
    const eq = vi.fn(() => ({ maybeSingle: async () => ({ data: { favourite_foods: ['Idli', 'Dosa'] }, error: null }) }));
    const result = await call(getNutritionPreferences, { context: { userId: 'owner', supabase: { from: () => ({ select: () => ({ eq }) }) } } });
    expect(eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(result).toEqual({ favourite_foods: ['Idli', 'Dosa'] });
  });
  it('reads plan history without any plan writes', async () => {
    const eq = vi.fn(() => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }));
    const from = vi.fn(() => ({ select: () => ({ eq }) }));
    expect(await call(getNutritionPlans, { context: { userId: 'owner', supabase: { from } } })).toEqual([]);
    expect(from).toHaveBeenCalledWith('nutrition_plans'); expect(eq).toHaveBeenCalledWith('user_id', 'owner');
  });
  it('deletes only owner preferences, never previous plans', async () => {
    const eq = vi.fn(async () => ({ error: null })); const from = vi.fn(() => ({ delete: () => ({ eq }) }));
    await call(deleteNutritionPreferences, { context: { userId: 'owner', supabase: { from } } });
    expect(from).toHaveBeenCalledTimes(1); expect(from).toHaveBeenCalledWith('nutrition_preferences'); expect(eq).toHaveBeenCalledWith('user_id', 'owner');
  });
  it('does not report success when saving fails', async () => {
    const upsert = () => ({ select: () => ({ single: async () => ({ data: null, error: { message: 'denied' } }) }) });
    await expect(call(saveNutritionPreferences, { data: input, context: { userId: 'owner', supabase: { from: () => ({ upsert }) } } })).rejects.toThrow('could not be saved');
  });
});