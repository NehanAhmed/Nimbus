/**
 * Issue export serializers (roadmap #17). Accepts the flattened rows the
 * export controller resolves (labels joined into a single string) and produces
 * a CSV (RFC-4180 quoting plus a formula-injection guard), a JSON document,
 * or a GitHub-style Markdown checklist.
 */

/** A single row as exported. Dates are ISO strings or null. */
export interface ExportRow {
  key: string;
  title: string;
  status: string;
  priority: string;
  type: string;
  estimate: number | null;
  assignee: string;
  labels: string;
  startDate: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type ExportFormat = "csv" | "json" | "markdown";

const CSV_COLUMNS: { header: string; pick: (row: ExportRow) => string }[] = [
  { header: "Key", pick: (row) => row.key },
  { header: "Title", pick: (row) => row.title },
  { header: "Status", pick: (row) => row.status },
  { header: "Priority", pick: (row) => row.priority },
  { header: "Type", pick: (row) => row.type },
  { header: "Estimate", pick: (row) => (row.estimate == null ? "" : String(row.estimate)) },
  { header: "Assignee", pick: (row) => row.assignee },
  { header: "Labels", pick: (row) => row.labels },
  { header: "Start date", pick: (row) => row.startDate ?? "" },
  { header: "Due date", pick: (row) => row.dueDate ?? "" },
  { header: "Completed at", pick: (row) => row.completedAt ?? "" },
  { header: "Created at", pick: (row) => row.createdAt },
  { header: "Updated at", pick: (row) => row.updatedAt },
];

/**
 * Quotes a CSV field per RFC-4180: wrap in double quotes when it contains a
 * comma, quote, newline, or carriage return; double any embedded quotes.
 */
function csvEscape(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Guards against spreadsheet formula injection: a cell that begins with `=`,
 * `+`, `-`, `@` (or whitespace before them) is prefixed with a single quote
 * so Excel/Sheets render it as text instead of evaluating it.
 */
function csvSafe(value: string): string {
  if (/^[\t\r\n ]*[=+\-@]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

/** Serializes rows to RFC-4180 CSV with a formula-injection guard. */
export function toCsv(rows: ExportRow[]): string {
  const lines = [
    CSV_COLUMNS.map((column) => csvEscape(column.header)).join(","),
    ...rows.map((row) =>
      CSV_COLUMNS.map((column) => csvEscape(csvSafe(column.pick(row)))).join(","),
    ),
  ];
  return `${lines.join("\r\n")}\r\n`;
}

/** Serializes rows to a JSON array (dates kept as ISO strings). */
export function toJson(rows: ExportRow[]): string {
  return `${JSON.stringify(rows, null, 2)}\n`;
}

const STATUS_TO_MARKER: Record<string, string> = {
  todo: " ",
  in_progress: "~",
  in_review: "~",
  done: "x",
};

/** Serializes rows to a GitHub-style task checklist, status as a checkbox. */
export function toMarkdown(rows: ExportRow[]): string {
  const lines = ["# Nimbus issues export", ""];
  for (const row of rows) {
    const marker = STATUS_TO_MARKER[row.status] ?? " ";
    const estimate = row.estimate == null ? "" : ` [${row.estimate}pt]`;
    const labels = row.labels ? ` \`${row.labels}\`` : "";
    lines.push(`- [${marker}] ${row.key} — ${row.title}${estimate}${labels}`);
  }
  return `${lines.join("\n")}\n`;
}