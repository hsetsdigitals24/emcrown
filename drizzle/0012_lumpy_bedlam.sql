ALTER TYPE "emcrown_admin"."audit_action" ADD VALUE 'members.viewed';--> statement-breakpoint
ALTER TYPE "emcrown_admin"."audit_action" ADD VALUE 'members.permissions_updated';--> statement-breakpoint
ALTER TYPE "emcrown_admin"."audit_action" ADD VALUE 'access.requested';--> statement-breakpoint
ALTER TYPE "emcrown_admin"."audit_action" ADD VALUE 'access.request_email';--> statement-breakpoint
ALTER TYPE "emcrown_admin"."audit_action" ADD VALUE 'access.request_resolved';--> statement-breakpoint
CREATE TABLE "emcrown_admin"."access_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"permission" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolved_by" uuid,
	CONSTRAINT "access_request_permission_valid" CHECK ("permission" in ('audit:read', 'content:read', 'content:edit', 'content:publish', 'physicians:read', 'physicians:profile', 'physicians:edit', 'physicians:manage', 'appointments:read', 'appointments:manage', 'contact:read')),
	CONSTRAINT "access_request_status_valid" CHECK ("emcrown_admin"."access_requests"."status" in ('pending', 'approved', 'denied')),
	CONSTRAINT "access_request_resolution_valid" CHECK (("emcrown_admin"."access_requests"."status" = 'pending' and "emcrown_admin"."access_requests"."resolved_at" is null and "emcrown_admin"."access_requests"."resolved_by" is null) or ("emcrown_admin"."access_requests"."status" <> 'pending' and "emcrown_admin"."access_requests"."resolved_at" is not null and "emcrown_admin"."access_requests"."resolved_by" is not null))
);
--> statement-breakpoint
CREATE TABLE "emcrown_admin"."admin_email_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_email_outbox_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "admin_email_attempts" CHECK ("emcrown_admin"."admin_email_outbox"."attempts" between 0 and 5)
);
--> statement-breakpoint
ALTER TABLE "emcrown_admin"."memberships" ADD COLUMN "permissions" text[] DEFAULT ARRAY['portal:read','notifications:read']::text[] NOT NULL;--> statement-breakpoint
UPDATE emcrown_admin.memberships
SET permissions = CASE role
  WHEN 'admin' THEN ARRAY['portal:read', 'notifications:read', 'audit:read', 'content:edit',
    'content:publish', 'physicians:read', 'physicians:profile', 'physicians:edit',
    'physicians:manage', 'appointments:read', 'appointments:manage', 'contact:read']::text[]
  WHEN 'staff' THEN ARRAY['portal:read', 'notifications:read', 'content:edit',
    'physicians:read', 'physicians:profile', 'appointments:read', 'appointments:manage',
    'contact:read']::text[]
  ELSE permissions
END;--> statement-breakpoint
ALTER TABLE "emcrown_admin"."access_requests" ADD CONSTRAINT "access_requests_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "emcrown_admin"."organisations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emcrown_admin"."access_requests" ADD CONSTRAINT "access_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "emcrown_admin"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emcrown_admin"."access_requests" ADD CONSTRAINT "access_requests_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "emcrown_admin"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emcrown_admin"."admin_email_outbox" ADD CONSTRAINT "admin_email_outbox_request_id_access_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "emcrown_admin"."access_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emcrown_admin"."admin_email_outbox" ADD CONSTRAINT "admin_email_outbox_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "emcrown_admin"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "access_request_one_pending" ON "emcrown_admin"."access_requests" USING btree ("organisation_id","user_id","permission") WHERE "emcrown_admin"."access_requests"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "access_request_org_status" ON "emcrown_admin"."access_requests" USING btree ("organisation_id","status","created_at");--> statement-breakpoint
CREATE INDEX "admin_email_available" ON "emcrown_admin"."admin_email_outbox" USING btree ("available_at");--> statement-breakpoint
ALTER TABLE "emcrown_admin"."memberships" ADD CONSTRAINT "membership_permissions_valid" CHECK ("permissions" <@ ARRAY['portal:read', 'notifications:read', 'audit:read', 'content:read', 'content:edit', 'content:publish', 'physicians:read', 'physicians:profile', 'physicians:edit', 'physicians:manage', 'appointments:read', 'appointments:manage', 'contact:read']::text[]);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION emcrown_admin.accept_invitation(invite_hash text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, emcrown_admin AS $$
DECLARE invitation emcrown_admin.invitations%ROWTYPE;
BEGIN
  SELECT * INTO invitation FROM emcrown_admin.invitations WHERE token_hash = invite_hash AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  PERFORM 1 FROM emcrown_admin.users WHERE id = invitation.user_id AND NOT active AND mfa_secret IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO emcrown_admin.memberships (organisation_id, user_id, role, active, permissions)
  VALUES (invitation.organisation_id, invitation.user_id, 'admin', true,
    ARRAY['portal:read', 'notifications:read']::text[]);
  DELETE FROM emcrown_admin.invitations WHERE token_hash = invite_hash;
  RETURN true;
END $$;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'emcrown_runtime') THEN
    EXECUTE 'GRANT UPDATE (permissions) ON emcrown_admin.memberships TO emcrown_runtime';
    EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON emcrown_admin.access_requests, emcrown_admin.admin_email_outbox TO emcrown_runtime';
  END IF;
END $$;