# Private Health Reports: proposed additions

Inspection found seven existing public tables, all with owner-only access. There is no report table, saved Doctor-Visit Summary table, Wellness Summary table, or storage bucket. Existing email/password sign-in and protected server calls will be reused.

Only health report metadata and private report storage will be added now. The Doctor-Visit Summary relationship and Wellness Summary table are held until the missing source of saved doctor summaries is confirmed. Existing tables and workflows remain unchanged.

The new `health_reports` table stores filename, private path, MIME type, byte size, optional category/date and processing status. Authenticated owners can read, add, edit and delete their own rows. Validation enforces the four statuses, PDF/JPEG/PNG formats, 10 MB maximum and owner-specific folder paths. Storage policies restrict access to the first folder matching the signed-in user's ID; no public access or overwrite permission is granted.

```sql
CREATE TABLE IF NOT EXISTS public.health_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_path text NOT NULL UNIQUE,
  file_type text NOT NULL,
  file_size bigint NOT NULL,
  report_category text,
  report_date date,
  processing_status text NOT NULL DEFAULT 'Uploaded',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.health_reports TO authenticated;
GRANT ALL ON public.health_reports TO service_role;
ALTER TABLE public.health_reports ENABLE ROW LEVEL SECURITY;
-- Owner-only policies use auth.uid() = user_id for every operation.
-- A validation trigger checks metadata, supported statuses, sizes and folder ownership.
-- Storage policies require bucket_id = 'health-reports' and the owner's UUID as the first folder.
```

The migration approval contains the complete SQL. The bucket is created through Supabase's Storage API, private with a 10 MB per-file limit. Short-lived signed links expire after 60 seconds.