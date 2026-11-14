CREATE TABLE public.period_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, entry_date date NOT NULL,
 flow text NOT NULL DEFAULT 'None' CHECK (flow IN ('None','Spotting','Light','Medium','Heavy')),
 pain text NOT NULL DEFAULT 'None' CHECK (pain IN ('None','Mild','Moderate','Severe')),
 symptoms text[] NOT NULL DEFAULT '{}' CHECK (symptoms <@ ARRAY['Bloating','Headache','Tiredness','Breast tenderness','Backache','Mood dips','Nausea','Trouble sleeping']::text[]),
 notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 2000), period_start boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,entry_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.period_entries TO authenticated;
GRANT ALL ON public.period_entries TO service_role;
ALTER TABLE public.period_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own period entries" ON public.period_entries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own period entries" ON public.period_entries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own period entries" ON public.period_entries FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own period entries" ON public.period_entries FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_period_entries_updated_at BEFORE UPDATE ON public.period_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();