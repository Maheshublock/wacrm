-- 063_library
-- Products, services and FAQs each account keeps ready to send in chat.
-- Each active item is mirrored into the AI knowledge base (one
-- ai_knowledge_documents row linked by library_item_id) so the AI agent
-- answers from the same prices and FAQs. Those mirrored documents are
-- hidden from the knowledge-base list and removed with their item.

CREATE TABLE IF NOT EXISTS library_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id   uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  kind         text NOT NULL CHECK (kind IN ('product', 'service', 'faq')),
  -- Product or service name; for an FAQ, the question.
  title        text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  -- Description; for an FAQ, the answer.
  body         text NOT NULL DEFAULT '' CHECK (char_length(body) <= 4000),
  price        numeric(14, 2) CHECK (price IS NULL OR price >= 0),
  currency     text CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  -- Shown after the price, e.g. "per person", "per night".
  price_note   text CHECK (price_note IS NULL OR char_length(price_note) <= 60),
  link_url     text CHECK (link_url IS NULL OR char_length(link_url) <= 1000),
  image_url    text CHECK (image_url IS NULL OR char_length(image_url) <= 1000),
  category     text CHECK (category IS NULL OR char_length(category) <= 60),
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS library_items_account_kind_idx
  ON library_items (account_id, kind, title);

ALTER TABLE library_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS library_items_select ON library_items;
DROP POLICY IF EXISTS library_items_insert ON library_items;
DROP POLICY IF EXISTS library_items_update ON library_items;
DROP POLICY IF EXISTS library_items_delete ON library_items;
CREATE POLICY library_items_select ON library_items FOR SELECT
  USING (is_account_member(account_id));
CREATE POLICY library_items_insert ON library_items FOR INSERT
  WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY library_items_update ON library_items FOR UPDATE
  USING (is_account_member(account_id, 'agent'));
CREATE POLICY library_items_delete ON library_items FOR DELETE
  USING (is_account_member(account_id, 'agent'));

DROP TRIGGER IF EXISTS set_updated_at ON library_items;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON library_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

GRANT ALL ON library_items TO anon, authenticated, service_role;

-- Link knowledge documents to the library item they mirror.
ALTER TABLE ai_knowledge_documents
  ADD COLUMN IF NOT EXISTS library_item_id uuid
  REFERENCES library_items(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS ai_knowledge_documents_library_item_uidx
  ON ai_knowledge_documents (library_item_id)
  WHERE library_item_id IS NOT NULL;

-- Public bucket for product and service photos: library/{account_id}/...
-- Agents+ of that account may write.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('library', 'library', TRUE, 5242880,
        ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Library images are publicly readable" ON storage.objects;
CREATE POLICY "Library images are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'library');

DROP POLICY IF EXISTS "Account agents upload library images" ON storage.objects;
CREATE POLICY "Account agents upload library images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'library'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_account_member(((storage.foldername(name))[1])::uuid, 'agent')
      ELSE FALSE
    END
  );

DROP POLICY IF EXISTS "Account agents update library images" ON storage.objects;
CREATE POLICY "Account agents update library images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'library'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_account_member(((storage.foldername(name))[1])::uuid, 'agent')
      ELSE FALSE
    END
  );

DROP POLICY IF EXISTS "Account agents delete library images" ON storage.objects;
CREATE POLICY "Account agents delete library images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'library'
    AND CASE
      WHEN (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.is_account_member(((storage.foldername(name))[1])::uuid, 'agent')
      ELSE FALSE
    END
  );


-- redeem_invitation deletes the invitee's old account only when it holds
-- no data. Re-declared (unchanged apart from the new line) so library
-- items count as data and are never deleted with an "empty" account.
CREATE OR REPLACE FUNCTION public.redeem_invitation(
  p_token_hash TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_inv account_invitations%ROWTYPE;
  v_old_account_id UUID;
  v_old_account_owner UUID;
  v_has_other_members BOOLEAN;
  v_has_data BOOLEAN;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_inv
  FROM account_invitations
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE = '22023';
  END IF;
  IF v_inv.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation has already been redeemed'
      USING ERRCODE = '22023';
  END IF;
  IF v_inv.expires_at <= NOW() THEN
    RAISE EXCEPTION 'Invitation has expired' USING ERRCODE = '22023';
  END IF;

  SELECT p.account_id, a.owner_user_id
  INTO v_old_account_id, v_old_account_owner
  FROM profiles p
  JOIN accounts a ON a.id = p.account_id
  WHERE p.user_id = v_caller_id
  FOR UPDATE OF p, a;

  IF v_old_account_id IS NULL THEN
    RAISE EXCEPTION 'Caller has no profile' USING ERRCODE = '42501';
  END IF;

  IF v_old_account_id = v_inv.account_id THEN
    RAISE EXCEPTION 'You are already a member of this account'
      USING ERRCODE = '23505';
  END IF;

  IF v_old_account_owner <> v_caller_id THEN
    RAISE EXCEPTION 'You are already in a shared account; sign up with a different email to join this one'
      USING ERRCODE = '23505';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE account_id = v_old_account_id
      AND user_id <> v_caller_id
  ) INTO v_has_other_members;

  IF v_has_other_members THEN
    RAISE EXCEPTION 'Your account has other members; remove them or transfer ownership before joining another account'
      USING ERRCODE = '23505';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM contacts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM conversations WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM broadcasts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automations WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automation_logs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automation_pending_executions WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM flows WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM flow_runs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM pipelines WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM deals WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM message_templates WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM tags WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM custom_fields WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM contact_notes WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM whatsapp_config WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM api_keys WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM webhook_endpoints WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM quick_replies WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM library_items WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM notifications WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_configs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_knowledge_documents WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_knowledge_chunks WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_usage_log WHERE account_id = v_old_account_id
    LIMIT 1
  ) INTO v_has_data;

  IF v_has_data THEN
    RAISE EXCEPTION 'Your account already contains data; sign up with a different email to join this one'
      USING ERRCODE = '23505';
  END IF;

  UPDATE profiles
  SET account_id = v_inv.account_id,
      account_role = v_inv.role
  WHERE user_id = v_caller_id;

  UPDATE account_invitations
  SET accepted_at = NOW(),
      accepted_by_user_id = v_caller_id
  WHERE id = v_inv.id;

  DELETE FROM accounts WHERE id = v_old_account_id;

  RETURN v_inv.account_id;
END;
$$;

ALTER FUNCTION public.redeem_invitation(TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.redeem_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_invitation(TEXT) TO authenticated;

