ALTER TABLE "issue_templates" ADD COLUMN "type" text DEFAULT 'task' NOT NULL;--> statement-breakpoint
ALTER TABLE "issue_templates" ADD COLUMN "estimate" integer;--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "type" text DEFAULT 'task' NOT NULL;--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "estimate" integer;--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "completed_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "issues_workspace_type_idx" ON "issues" ("workspace_id","type");--> statement-breakpoint
CREATE INDEX "issues_workspace_completed_idx" ON "issues" ("workspace_id","completed_at");