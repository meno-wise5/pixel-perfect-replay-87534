import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { nutritionPreferenceSchema } from './nutrition-preferences';

export const getNutritionPreferences = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.from('nutrition_preferences').select('*').eq('user_id', context.userId).maybeSingle();
  if (error) throw new Error('Your food preferences could not be loaded. Please try again.');
  return data;
});
export const saveNutritionPreferences = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => nutritionPreferenceSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from('nutrition_preferences')
      .upsert({ ...data, age_group: data.age_group || null, glass_size_ml: data.glass_size_ml ?? 250, user_id: context.userId }, { onConflict: 'user_id' }).select('*').single();
    if (error) throw new Error('Your preferences could not be saved. Your answers are still here; please try again.');
    return row;
  });
export const deleteNutritionPreferences = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { error } = await context.supabase.from('nutrition_preferences').delete().eq('user_id', context.userId);
  if (error) throw new Error('Your preferences could not be deleted. Please try again.');
  return { ok: true };
});
// No plan mutation endpoints: generation and review are deliberately not connected.
export const getNutritionPlans = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.from('nutrition_plans').select('id,preference_id,review_status,created_at,updated_at,plan_content,source_references')
    .eq('user_id', context.userId).order('created_at', { ascending: false }).limit(100);
  if (error) throw new Error('Your plan history could not be loaded. Please try again.');
  return data;
});