CREATE TABLE public.wellness_ai_consents (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 granted boolean NOT NULL DEFAULT false,
 consent_version text NOT NULL CHECK (length(consent_version) BETWEEN 1 AND 80),
 consent_timestamp timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.wellness_ai_consents TO authenticated;
GRANT ALL ON public.wellness_ai_consents TO service_role;
ALTER TABLE public.wellness_ai_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY wellness_consent_owner_read ON public.wellness_ai_consents FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY wellness_consent_owner_insert ON public.wellness_ai_consents FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY wellness_consent_owner_update ON public.wellness_ai_consents FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE FUNCTION public.timestamp_wellness_consent() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.consent_timestamp=now(); NEW.updated_at=now(); IF TG_OP='UPDATE' THEN NEW.created_at=OLD.created_at; END IF; RETURN NEW; END $$;
CREATE TRIGGER wellness_consent_timestamp BEFORE INSERT OR UPDATE ON public.wellness_ai_consents FOR EACH ROW EXECUTE FUNCTION public.timestamp_wellness_consent();