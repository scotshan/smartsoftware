CREATE TABLE IF NOT EXISTS public.login_branding (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  background_path text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.login_branding ENABLE ROW LEVEL SECURITY;

INSERT INTO public.login_branding (id)
VALUES (true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'login_branding'
      AND policyname = 'login_branding_public_read'
  ) THEN
    CREATE POLICY login_branding_public_read
      ON public.login_branding FOR SELECT TO anon, authenticated
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'login_branding'
      AND policyname = 'login_branding_platform_admin_write'
  ) THEN
    CREATE POLICY login_branding_platform_admin_write
      ON public.login_branding FOR ALL TO authenticated
      USING (public.is_platform_admin())
      WITH CHECK (public.is_platform_admin());
  END IF;
END $$;

GRANT SELECT ON public.login_branding TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.login_branding TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'login-backgrounds',
  'login-backgrounds',
  true,
  8388608,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 8388608,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'login_backgrounds_public_read'
  ) THEN
    CREATE POLICY login_backgrounds_public_read
      ON storage.objects FOR SELECT TO anon, authenticated
      USING (bucket_id = 'login-backgrounds');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'login_backgrounds_platform_admin_insert'
  ) THEN
    CREATE POLICY login_backgrounds_platform_admin_insert
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'login-backgrounds' AND public.is_platform_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'login_backgrounds_platform_admin_update'
  ) THEN
    CREATE POLICY login_backgrounds_platform_admin_update
      ON storage.objects FOR UPDATE TO authenticated
      USING (bucket_id = 'login-backgrounds' AND public.is_platform_admin())
      WITH CHECK (bucket_id = 'login-backgrounds' AND public.is_platform_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'login_backgrounds_platform_admin_delete'
  ) THEN
    CREATE POLICY login_backgrounds_platform_admin_delete
      ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'login-backgrounds' AND public.is_platform_admin());
  END IF;
END $$;
