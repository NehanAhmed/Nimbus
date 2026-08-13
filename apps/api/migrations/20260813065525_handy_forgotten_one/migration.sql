CREATE TABLE "issue_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"issue_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"body" text NOT NULL,
	"parent_comment_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_counters" (
	"workspace_id" uuid PRIMARY KEY,
	"last_issue_number" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "number" integer;--> statement-breakpoint
ALTER TABLE "issues" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Backfill existing issues with a per-workspace sequence (oldest first), then
-- seed the counters table from the max, so the next create continues the run.
UPDATE "issues" SET "number" = seq."row_num" FROM (
  SELECT "id", row_number() OVER (PARTITION BY "workspace_id" ORDER BY "created_at", "id") AS "row_num"
  FROM "issues"
) seq WHERE "issues"."id" = seq."id";--> statement-breakpoint
INSERT INTO "workspace_counters" ("workspace_id", "last_issue_number")
SELECT "workspace_id", MAX("number") FROM "issues" GROUP BY "workspace_id"
ON CONFLICT ("workspace_id") DO NOTHING;--> statement-breakpoint
ALTER TABLE "issues" ALTER COLUMN "number" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "issue_comments_issue_created_idx" ON "issue_comments" ("issue_id","created_at");--> statement-breakpoint
CREATE INDEX "issue_comments_parent_idx" ON "issue_comments" ("parent_comment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "issues_workspace_number_idx" ON "issues" ("workspace_id","number");--> statement-breakpoint
CREATE INDEX "issues_status_position_idx" ON "issues" ("status","position");--> statement-breakpoint
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_issue_id_issues_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id");--> statement-breakpoint
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_parent_comment_id_issue_comments_id_fkey" FOREIGN KEY ("parent_comment_id") REFERENCES "issue_comments"("id");--> statement-breakpoint
ALTER TABLE "workspace_counters" ADD CONSTRAINT "workspace_counters_workspace_id_workspaces_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id");