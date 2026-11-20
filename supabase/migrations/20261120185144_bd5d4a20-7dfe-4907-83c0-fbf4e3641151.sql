ALTER TABLE public.wellness_summaries ALTER COLUMN doctor_summary_id DROP NOT NULL;
CREATE OR REPLACE FUNCTION public.validate_wellness_summary() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE report_id text;
BEGIN
 IF NOT NEW.ai_consent THEN RAISE EXCEPTION 'Consent is required'; END IF;
 IF TG_OP='INSERT' AND NOT EXISTS(SELECT 1 FROM public.wellness_ai_consents WHERE user_id=NEW.user_id AND granted=true AND consent_version='2026-11-20.v1') THEN RAISE EXCEPTION 'consent_required'; END IF;
 IF length(trim(NEW.request_id))=0 OR length(NEW.request_id)>200 THEN RAISE EXCEPTION 'Invalid request ID'; END IF;
 IF NEW.doctor_summary_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.doctor_visit_summaries WHERE id=NEW.doctor_summary_id AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Doctor summary must belong to the same owner'; END IF;
 IF jsonb_typeof(NEW.report_ids)<>'array' THEN RAISE EXCEPTION 'Report IDs must be an array'; END IF;
 IF jsonb_array_length(NEW.report_ids)<1 THEN RAISE EXCEPTION 'At least one report is required'; END IF;
 FOR report_id IN SELECT jsonb_array_elements_text(NEW.report_ids) LOOP
 IF NOT EXISTS(SELECT 1 FROM public.health_reports WHERE id=report_id::uuid AND user_id=NEW.user_id) THEN RAISE EXCEPTION 'Report must belong to the same owner'; END IF;
 END LOOP;
 IF TG_OP='UPDATE' AND (NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.request_id IS DISTINCT FROM OLD.request_id OR NEW.doctor_summary_id IS DISTINCT FROM OLD.doctor_summary_id OR NEW.report_ids IS DISTINCT FROM OLD.report_ids OR NEW.wellness_content IS DISTINCT FROM OLD.wellness_content OR NEW.ai_consent IS DISTINCT FROM OLD.ai_consent) THEN RAISE EXCEPTION 'Generated summary and references are immutable'; END IF;
 RETURN NEW;
END $$;