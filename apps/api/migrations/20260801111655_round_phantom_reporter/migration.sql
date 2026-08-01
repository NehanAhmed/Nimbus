ALTER TABLE "users" ADD CONSTRAINT "users_name_key" UNIQUE("name");--> statement-breakpoint
CREATE UNIQUE INDEX "labels_workspace_id_name_index" ON "labels" ("workspace_id","name");