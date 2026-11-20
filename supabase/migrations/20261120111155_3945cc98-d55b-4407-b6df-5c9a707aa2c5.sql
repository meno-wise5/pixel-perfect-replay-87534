CREATE TABLE IF NOT EXISTS public.health_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 file_name text NOT NULL, file_path text NOT NULL UNIQUE, file_type text NOT NULL, file_size bigint NOT NULL,
 report_category text, report_date date, processing_status text NOT NULL DEFAULT 'Uploaded',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.health_reports TO authenticated;
GRANT ALL ON public.health_reports TO service_role;
ALTER TABLE public.health_reports ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='health_reports' AND policyname='health_reports_owner_select') THEN
 CREATE POLICY health_reports_owner_select ON public.health_reports FOR SELECT TO authenticated USING (auth.uid()=user_id);
 CREATE POLICY health_reports_owner_insert ON public.health_reports FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
 CREATE POLICY health_reports_owner_update ON public.health_reports FOR UPDATE TO authenticated USING (auth.uid()=user_id) WITH CHECK (auth.uid()=user_id);
 CREATE POLICY health_reports_owner_delete ON public.health_reports FOR DELETE TO authenticated USING (auth.uid()=user_id);
 END IF;
END $$;
CREATE INDEX IF NOT EXISTS health_reports_owner_created ON public.health_reports(user_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.validate_health_report() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.file_type NOT IN ('application/pdf','image/jpeg','image/png') OR NEW.file_size<=0 OR NEW.file_size>10485760 THEN RAISE EXCEPTION 'Unsupported report type or size'; END IF;
 IF NEW.processing_status NOT IN ('Uploaded','Processing','Processed','Failed') THEN RAISE EXCEPTION 'Invalid processing status'; END IF;
 IF NEW.file_name='' OR length(NEW.file_name)>255 OR NEW.file_name ~ '[/\\]' THEN RAISE EXCEPTION 'Invalid filename'; END IF;
 IF NEW.file_path <> NEW.user_id::text || '/' || NEW.id::text || '/' || NEW.file_name THEN RAISE EXCEPTION 'Invalid report path'; END IF;
 IF NEW.file_name !~* '\.(pdf|jpg|jpeg|png)$' THEN RAISE EXCEPTION 'Unsupported file extension'; END IF;
 IF TG_OP='UPDATE' AND (NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.id IS DISTINCT FROM OLD.id OR NEW.file_path IS DISTINCT FROM OLD.file_path OR NEW.file_type IS DISTINCT FROM OLD.file_type OR NEW.file_size IS DISTINCT FROM OLD.file_size OR NEW.file_name IS DISTINCT FROM OLD.file_name) THEN RAISE EXCEPTION 'Report file metadata is immutable'; END IF;
 RETURN NEW;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.health_reports'::regclass AND tgname='validate_health_reports') THEN
 CREATE TRIGGER validate_health_reports BEFORE INSERT OR UPDATE ON public.health_reports FOR EACH ROW EXECUTE FUNCTION public.validate_health_report(); END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.health_reports'::regclass AND tgname='health_reports_updated') THEN
 CREATE TRIGGER health_reports_updated BEFORE UPDATE ON public.health_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='health_reports_private_read') THEN
 CREATE POLICY health_reports_private_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='health-reports' AND (storage.foldername(name))[1]=auth.uid()::text);
 CREATE POLICY health_reports_private_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='health-reports' AND (storage.foldername(name))[1]=auth.uid()::text AND array_length(storage.foldername(name),1)=2 AND lower(storage.extension(name)) IN ('pdf','jpg','jpeg','png') AND metadata->>'mimetype' IN ('application/pdf','image/jpeg','image/png') AND (metadata->>'size')::bigint BETWEEN 1 AND 10485760);
 CREATE POLICY health_reports_private_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='health-reports' AND (storage.foldername(name))[1]=auth.uid()::text);
 END IF;
END $$;