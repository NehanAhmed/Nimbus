import { and, eq, lte, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { issueTemplates } from "../db/schema.js";
import {
  createIssueFromTemplate,
  reanchorNextRunAt,
} from "../helpers/template.helper.js";

/**
 * Recurring-template scheduler (roadmap #14). Runs in-process on a fixed
 * interval (plus one catch-up pass at boot); each tick materializes every
 * due template into a new issue and advances its `next_run_at`.
 *
 * Concurrency: the neon-http driver is stateless, so Postgres advisory locks
 * cannot work. Instead each template is claimed with an atomic conditional
 * UPDATE (`WHERE next_run_at <= now()`): a second process racing on the same
 * template loses the claim (0 rows returned) and skips it — exactly-once
 * per template without transactions.
 *
 * Failure handling: if materializing the issue fails, the claim is rolled
 * back (conditionally, so a newer value is never clobbered) and the next tick
 * retries. Missed runs are skipped, not replayed: a template that is more
 * than two intervals overdue re-anchors from `now`.
 */

const TICK_INTERVAL_MS = 60_000;

let timer: NodeJS.Timeout | null = null;
// Guards against overlapping ticks if a tick ever outlives the interval.
let tickInProgress = false;

async function processDueTemplates(): Promise<void> {
  if (tickInProgress) return;
  tickInProgress = true;
  try {
    const due = await db
      .select()
      .from(issueTemplates)
      .where(
        and(
          sql`${issueTemplates.recurrence} != 'none'`,
          lte(issueTemplates.nextRunAt, new Date()),
        ),
      );

    for (const template of due) {
      await processTemplate(template);
    }
  } catch (error) {
    console.error("Recurrence tick failed:", error);
  } finally {
    tickInProgress = false;
  }
}

async function processTemplate(
  template: typeof issueTemplates.$inferSelect,
): Promise<void> {
  if (!template.nextRunAt) return;

  const now = new Date();
  const nextRunAt = reanchorNextRunAt(
    template.recurrence,
    template.nextRunAt,
    now,
  );

  // Atomic claim. `next_run_at` is compared in SQL so the check and the
  // advance happen in one statement; another process claiming the same
  // template first makes this update match 0 rows.
  const [claimed] = await db
    .update(issueTemplates)
    .set({ nextRunAt })
    .where(
      and(
        eq(issueTemplates.id, template.id),
        sql`${issueTemplates.nextRunAt} <= now()`,
      ),
    )
    .returning({ id: issueTemplates.id });

  if (!claimed) return;

  try {
    await createIssueFromTemplate(
      template.workspaceId,
      template,
      template.createdById,
    );
  } catch (error) {
    // Roll the claim back so the next tick retries. The conditional WHERE
    // restores only if the value is still ours (no newer value won since).
    console.error("Failed to materialize recurring template:", error);
    await db
      .update(issueTemplates)
      .set({ nextRunAt: template.nextRunAt })
      .where(
        and(
          eq(issueTemplates.id, template.id),
          eq(issueTemplates.nextRunAt, nextRunAt),
        ),
      );
  }
}

/** Starts the interval timer and runs one immediate catch-up pass. */
export function startRecurrenceScheduler(): void {
  if (timer) return;
  void processDueTemplates();
  timer = setInterval(() => {
    void processDueTemplates();
  }, TICK_INTERVAL_MS);
  // Never keeps the process alive on its own — the HTTP server does that.
  timer.unref();
}

/** Stops the interval timer (used on shutdown; the in-flight tick finishes). */
export function stopRecurrenceScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}