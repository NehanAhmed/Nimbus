import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: resolve(import.meta.dir, "../.env.local") });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not configured");
  process.exit(1);
}

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: bun scripts/apply-sql.ts <path-to-sql-file>");
  process.exit(1);
}

const sqlText = readFileSync(resolve(filePath), "utf8");
const statements = sqlText
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

if (statements.length === 0) {
  console.error(`No statements found in ${filePath}`);
  process.exit(1);
}

const sql = neon(databaseUrl);

for (const statement of statements) {
  const preview = statement.replace(/\s+/g, " ").slice(0, 80);
  console.log(`Applying: ${preview}...`);
  await sql.query(statement);
}

console.log(`Applied ${statements.length} statements from ${filePath}`);
