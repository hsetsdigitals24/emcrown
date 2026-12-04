-- Keep ownership read-only to the runtime role while serializing owner operations.
CREATE FUNCTION emcrown_admin.lock_ownership_for_owner(session_hash text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, emcrown_admin AS $$
DECLARE actor emcrown_admin.sessions%ROWTYPE; current_owner_id uuid;
BEGIN
  SELECT * INTO actor FROM sessions WHERE token_hash = session_hash AND stage = 'full'
    AND expires_at > now() AND last_seen_at > now() - interval '30 minutes';
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT owner_id INTO current_owner_id FROM ownership
    WHERE organisation_id = actor.organisation_id FOR UPDATE;
  IF NOT FOUND OR current_owner_id <> actor.user_id THEN RETURN false; END IF;
  RETURN true;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION emcrown_admin.lock_ownership_for_owner(text) FROM PUBLIC;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'emcrown_runtime') THEN
    GRANT EXECUTE ON FUNCTION emcrown_admin.lock_ownership_for_owner(text) TO emcrown_runtime;
  END IF;
END $$;