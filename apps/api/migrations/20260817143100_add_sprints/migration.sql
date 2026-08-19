CREATE TABLE "sprint_issues" (
	"sprint_id" uuid,
	"issue_id" uuid,
	"added_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sprint_issues_pkey" PRIMARY KEY("sprint_id","issue_id")
);
--> statement-breakpoint
CREATE TABLE "sprints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"goal" text,
	"start_date" timestamp with time zone,
	"end_date" timestamp with time zone,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "sprint_issues_issue_idx" ON "sprint_issues" ("issue_id");--> statement-breakpoint
CREATE INDEX "sprints_workspace_created_idx" ON "sprints" ("workspace_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sprints_one_active_per_workspace_idx" ON "sprints" ("workspace_id") WHERE "is_active" = true;--> statement-breakpoint
ALTER TABLE "sprint_issues" ADD CONSTRAINT "sprint_issues_sprint_id_sprints_id_fkey" FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sprint_issues" ADD CONSTRAINT "sprint_issues_issue_id_issues_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sprints" ADD CONSTRAINT "sprints_workspace_id_workspaces_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id");