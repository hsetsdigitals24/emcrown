ALTER TYPE "emcrown_admin"."audit_action" ADD VALUE 'contact.viewed';--> statement-breakpoint
CREATE TABLE "emcrown_admin"."contact_messages" (
	"id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"payload" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contact_messages_organisation_id_id_pk" PRIMARY KEY("organisation_id","id")
);
--> statement-breakpoint
ALTER TABLE "emcrown_admin"."contact_messages" ADD CONSTRAINT "contact_messages_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "emcrown_admin"."organisations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contact_message_received" ON "emcrown_admin"."contact_messages" USING btree ("organisation_id","received_at" DESC NULLS LAST,"id" DESC NULLS LAST);
--> statement-breakpoint
REVOKE ALL ON emcrown_admin.contact_messages FROM PUBLIC;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'emcrown_runtime') THEN
    GRANT SELECT, INSERT ON emcrown_admin.contact_messages TO emcrown_runtime;
  END IF;
END $$;
