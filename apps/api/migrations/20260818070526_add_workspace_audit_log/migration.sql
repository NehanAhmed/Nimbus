CREATE TABLE "workspace_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"workspace_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"action" text NOT NULL,
	"meta" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "workspace_audit_log_action_check" CHECK ("action" in ('workspace_created', 'workspace_renamed', 'member_joined', 'member_role_changed', 'member_removed', 'invite_created', 'invite_revoked', 'label_deleted'))
);
--> statement-breakpoint
CREATE INDEX "workspace_audit_workspace_created_idx" ON "workspace_audit_log" ("workspace_id","created_at");--> statement-breakpoint
ALTER TABLE "workspace_audit_log" ADD CONSTRAINT "workspace_audit_log_workspace_id_workspaces_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "workspace_audit_log" ADD CONSTRAINT "workspace_audit_log_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");