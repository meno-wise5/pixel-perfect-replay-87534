CREATE TABLE public.nutrition_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  age_group text,
  age integer CHECK (age BETWEEN 18 AND 90),
  height_cm numeric CHECK (height_cm BETWEEN 120 AND 210),
  weight_kg numeric CHECK (weight_kg BETWEEN 30 AND 250),
  country text NOT NULL,
  state text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  diet_type text NOT NULL,
  diet_other text NOT NULL DEFAULT '',
  cuisine_regions text[] NOT NULL DEFAULT '{}'::text[],
  favourite_foods text[] NOT NULL DEFAULT '{}'::text[],
  disliked_foods text[] NOT NULL DEFAULT '{}'::text[],
  allergies text[] NOT NULL DEFAULT '{}'::text[],
  allergy_other text NOT NULL DEFAULT '',
  health_conditions text[] NOT NULL DEFAULT '{}'::text[],
  health_other text NOT NULL DEFAULT '',
  activity_level text NOT NULL,
  meals_per_day integer NOT NULL CHECK (meals_per_day IN (3, 4, 5)),
  max_prep_time_min integer NOT NULL CHECK (max_prep_time_min > 0),
  budget_band text NOT NULL CHECK (budget_band IN ('Low', 'Medium')),
  nutrition_goals text[] NOT NULL DEFAULT '{}'::text[],
  hydration_goal integer CHECK (hydration_goal > 0),
  glass_size_ml integer NOT NULL DEFAULT 250 CHECK (glass_size_ml BETWEEN 1 AND 5000),
  health_information_consent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT nutrition_preferences_health_consent CHECK (
    health_information_consent OR (cardinality(health_conditions) = 0 AND health_other = '')
  )
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nutrition_preferences TO authenticated;
GRANT ALL ON public.nutrition_preferences TO service_role;
ALTER TABLE public.nutrition_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY nutrition_preferences_owner_select ON public.nutrition_preferences
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY nutrition_preferences_owner_insert ON public.nutrition_preferences
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY nutrition_preferences_owner_update ON public.nutrition_preferences
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY nutrition_preferences_owner_delete ON public.nutrition_preferences
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER nutrition_preferences_updated
  BEFORE UPDATE ON public.nutrition_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.nutrition_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  preference_id uuid REFERENCES public.nutrition_preferences(id) ON DELETE SET NULL,
  plan_content jsonb NOT NULL,
  source_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  review_status text NOT NULL DEFAULT 'Pending'
    CHECK (review_status IN ('Pending', 'Review required', 'Approved', 'Rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.nutrition_plans TO authenticated;
GRANT ALL ON public.nutrition_plans TO service_role;
ALTER TABLE public.nutrition_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY nutrition_plans_owner_select ON public.nutrition_plans
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY nutrition_plans_owner_delete ON public.nutrition_plans
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER nutrition_plans_updated
  BEFORE UPDATE ON public.nutrition_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX nutrition_plans_owner_created ON public.nutrition_plans (user_id, created_at DESC);
CREATE INDEX nutrition_plans_preference_id ON public.nutrition_plans (preference_id);