DROP POLICY IF EXISTS health_reports_private_upload ON storage.objects;
CREATE POLICY health_reports_private_upload ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'health-reports'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND array_length(storage.foldername(name), 1) = 2
  AND lower(storage.extension(name)) = ANY (ARRAY['pdf','jpg','jpeg','png'])
);