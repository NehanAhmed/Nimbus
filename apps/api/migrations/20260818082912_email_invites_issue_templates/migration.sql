CREATE TABLE "issue_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"priority" text DEFAULT 'none' NOT NULL,
	"assignee_id" uuid,
	"label_ids" jsonb DEFAULT '[]' NOT NULL,
	"recurrence" text DEFAULT 'none' NOT NULL,
	"next_run_at" timestamp with time zone,
	"created_by_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workspace_invites" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "workspace_invites" ADD COLUMN "invitee_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "issue_templates_workspace_name_idx" ON "issue_templates" ("workspace_id","name");--> statement-breakpoint
CREATE INDEX "issue_templates_workspace_created_idx" ON "issue_templates" ("workspace_id","created_at");--> statement-breakpoint
CREATE INDEX "issue_templates_next_run_idx" ON "issue_templates" ("next_run_at");--> statement-breakpoint
ALTER TABLE "issue_templates" ADD CONSTRAINT "issue_templates_workspace_id_workspaces_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "issue_templates" ADD CONSTRAINT "issue_templates_assignee_id_users_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "issue_templates" ADD CONSTRAINT "issue_templates_created_by_id_users_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "workspace_invites" ADD CONSTRAINT "workspace_invites_invitee_id_users_id_fkey" FOREIGN KEY ("invitee_id") REFERENCES "users"("id");