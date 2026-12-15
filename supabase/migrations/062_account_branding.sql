-- 062_account_branding
-- White-label branding per account: the name, tagline, logo and colour
-- the account's team sees in the app. NULL = the product default.
-- Editable by admins+ through the existing accounts_update RLS policy.

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS brand_name text;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS brand_tagline text;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS brand_logo_url text;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS brand_color text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'accounts_brand_color_hex'
  ) THEN
    ALTER TABLE accounts ADD CONSTRAINT accounts_brand_color_hex
      CHECK (brand_color IS NULL OR brand_color ~ '^#[0-9a-fA-F]{6}$');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'accounts_brand_text_len'
  ) THEN
    ALTER TABLE accounts ADD CONSTRAINT accounts_brand_text_len
      CHECK (
        (brand_name IS NULL OR char_length(brand_name) <= 60)
        AND (brand_tagline IS NULL OR char_length(brand_tagline) <= 60)
        AND (brand_logo_url IS NULL OR char_length(brand_logo_url) <= 1000)
      );
  END IF;
END $$;

-- Public bucket for brand logos: branding/{account_id}/logo-<ts>.<ext>
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'branding',
  'branding',
  TRUE,
  1048576, -- 1 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Only admins+ of the account named by the first folder may write.
-- The CASE keeps a non-UUID folder from ever reaching the uuid cast.
DROP POLICY IF EXISTS "Brand logos are publicly readable" ON storage.objects;
CREATE POLICY "Brand logos are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'branding');

DROP POLICY IF EXISTS "Account admins upload brand logos" ON storage.objects;
CREATE POLICY "Account admins upload brand logos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'branding'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_account_member(((storage.foldername(name))[1])::uuid, 'admin')
      ELSE FALSE
    END
  );

DROP POLICY IF EXISTS "Account admins update brand logos" ON storage.objects;
CREATE POLICY "Account admins update brand logos"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'branding'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_account_member(((storage.foldername(name))[1])::uuid, 'admin')
      ELSE FALSE
    END
  );

DROP POLICY IF EXISTS "Account admins delete brand logos" ON storage.objects;
CREATE POLICY "Account admins delete brand logos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'branding'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_account_member(((storage.foldername(name))[1])::uuid, 'admin')
      ELSE FALSE
    END
  );
