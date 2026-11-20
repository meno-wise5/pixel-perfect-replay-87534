CREATE TABLE IF NOT EXISTS public.doctor_visit_summaries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, start_date date NOT NULL, end_date date NOT NULL, summary text NOT NULL, module_status jsonb NOT NULL DEFAULT '{}'::jsonb, generated_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,DELETE ON public.doctor_visit_summaries TO authenticated;
GRANT ALL ON public.doctor_visit_summaries TO service_role;
ALTER TABLE public.doctor_visit_summaries ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='doctor_visit_summaries' AND policyname='doctor_visit_summaries_owner_read') THEN
CREATE POLICY doctor_visit_summaries_owner_read ON public.doctor_visit_summaries FOR SELECT TO authenticated USING(auth.uid()=user_id);
CREATE POLICY doctor_visit_summaries_owner_insert ON public.doctor_visit_summaries FOR INSERT TO authenticated WITH CHECK(auth.uid()=user_id);
CREATE POLICY doctor_visit_summaries_owner_delete ON public.doctor_visit_summaries FOR DELETE TO authenticated USING(auth.uid()=user_id);
END IF; END $$;
CREATE INDEX IF NOT EXISTS doctor_visit_summaries_owner_created ON public.doctor_visit_summaries(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS public.wellness_summaries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, doctor_summary_id uuid NOT NULL REFERENCES public.doctor_visit_summaries(id) ON DELETE RESTRICT, report_ids jsonb NOT NULL,request_id text NOT NULL,wellness_content jsonb NOT NULL, user_comments text NOT NULL DEFAULT '', ai_consent boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_id));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.wellness_summaries TO authenticated;
GRANT ALL ON public.wellness_summaries TO service_role;
ALTER TABLE public.wellness_summaries ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='wellness_summaries' AND policyname='wellness_summaries_owner_read') THEN
CREATE POLICY wellness_summaries_owner_read ON public.wellness_summaries FOR SELECT TO authenticated USING(auth.uid()=user_id);
CREATE POLICY wellness_summaries_owner_insert ON public.wellness_summaries FOR INSERT TO authenticated WITH CHECK(auth.uid()=user_id);
CREATE POLICY wellness_summaries_owner_update ON public.wellness_summaries FOR UPDATE TO authenticated USING(auth.uid()=user_id) WITH CHECK(auth.uid()=user_id);
CREATE POLICY wellness_summaries_owner_delete ON public.wellness_summaries FOR DELETE TO authenticated USING(auth.uid()=user_id);
END IF; END $$;
CREATE INDEX IF NOT EXISTS wellness_summaries_owner_created ON public.wellness_summaries(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS wellness_summaries_doctor_reference ON public.wellness_summaries(doctor_summary_id);
CREATE OR REPLACE FUNCTION public.validate_wellness_summary() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE report_id text;
BEGIN
 IF NOT NEW.ai_consent THEN RAISE EXCEPTION 'Consent is required'; END IF;
 IF length(trim(NEW.request_id))=0 OR length(NEW.request_id)>200 THEN RAISE EXCEPTION 'Invalid request ID'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.doctor_visit_summaries WHERE id=NEW.doctor_summary_id AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Doctor summary must belong to the same owner'; END IF;
 IF jsonb_typeof(NEW.report_ids)<>'array' THEN RAISE EXCEPTION 'Report IDs must be an array'; END IF;
 IF jsonb_array_length(NEW.report_ids)<1 THEN RAISE EXCEPTION 'At least one report is required'; END IF;
 FOR report_id IN SELECT jsonb_array_elements_text(NEW.report_ids) LOOP
 IF NOT EXISTS(SELECT 1 FROM public.health_reports WHERE id=report_id::uuid AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Report must belong to the same owner'; END IF;
 END LOOP;
 IF TG_OP='UPDATE' AND (NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.request_id IS DISTINCT FROM OLD.request_id OR NEW.doctor_summary_id IS DISTINCT FROM OLD.doctor_summary_id OR NEW.report_ids IS DISTINCT FROM OLD.report_ids OR NEW.wellness_content IS DISTINCT FROM OLD.wellness_content OR NEW.ai_consent IS DISTINCT FROM OLD.ai_consent) THEN RAISE EXCEPTION 'Generated summary and references are immutable'; END IF;
 RETURN NEW;
END $$;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.wellness_summaries'::regclass AND tgname='validate_wellness_summaries') THEN CREATE TRIGGER validate_wellness_summaries BEFORE INSERT OR UPDATE ON public.wellness_summaries FOR EACH ROW EXECUTE FUNCTION public.validate_wellness_summary(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.wellness_summaries'::regclass AND tgname='wellness_summaries_updated') THEN CREATE TRIGGER wellness_summaries_updated BEFORE UPDATE ON public.wellness_summaries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.doctor_visit_summaries'::regclass AND tgname='doctor_visit_summaries_updated') THEN CREATE TRIGGER doctor_visit_summaries_updated BEFORE UPDATE ON public.doctor_visit_summaries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); END IF;
END $$;