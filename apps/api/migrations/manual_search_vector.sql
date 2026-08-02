-- Manual migration: issues.search_vector
--
-- Converts the unused `search_vector text` column into a generated tsvector
-- column backed by a GIN index for full-text search. This CANNOT be done with
-- drizzle-kit (no generated-column support), so it lives outside the
-- drizzle migrations and is applied by hand:
--
--   psql "$DATABASE_URL" -f apps/api/migrations/manual_search_vector.sql
--
-- WARNING: running `drizzle-kit push` or `drizzle-kit generate` after this
-- would compare the schema (text) against the DB (tsvector) and try to revert
-- the column. Never regenerate this column from the schema.

ALTER TABLE "issues" DROP COLUMN IF EXISTS "search_vector";

ALTER TABLE "issues"
  ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce("title", '') || ' ' || coalesce("description", ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS "issues_search_vector_idx"
  ON "issues" USING GIN ("search_vector");

-- Substring support: full-text search matches lexemes, not substrings
-- ("bug" does not match "bugfix"). A GIN trigram index on the same
-- title/description expression serves the ILIKE '%term%' branch of the
-- search filter without a full scan.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "issues_search_trgm_idx"
  ON "issues" USING GIN (
    (coalesce("title", '') || ' ' || coalesce("description", '')) gin_trgm_ops
  );
