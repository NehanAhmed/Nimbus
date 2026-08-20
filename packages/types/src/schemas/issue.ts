import { z } from "zod";
import {
  ESTIMATE_MAX,
  ESTIMATE_MIN,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from "../constants.js";

/**
 * An ISO-8601 datetime for an issue's start/due window. Nullable so a date can
 * be explicitly cleared on update; `null` and `undefined` are distinct (clear
 * vs. leave unchanged).
 */
const issueDateSchema = z
  .string()
  .datetime({ offset: true, message: "Date must be an ISO-8601 datetime" })
  .nullable()
  .optional();

/**
 * An integer story-point estimate (0–100). Nullable so an estimate can be
 * explicitly cleared on update; `null` and `undefined` are distinct (clear vs.
 * leave unchanged).
 */
const issueEstimateSchema = z.coerce
  .number()
  .int("Estimate must be a whole number")
  .min(ESTIMATE_MIN, `Estimate must be at least ${ESTIMATE_MIN}`)
  .max(ESTIMATE_MAX, `Estimate must be at most ${ESTIMATE_MAX}`)
  .nullable()
  .optional();

export const createIssueSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(200, "Title must be at most 200 characters"),
  description: z
    .string()
    .max(10000, "Description must be at most 10000 characters")
    .nullable()
    .optional(),
  status: z.enum(ISSUE_STATUSES).default("todo"),
  priority: z.enum(ISSUE_PRIORITIES).default("none"),
  type: z.enum(ISSUE_TYPES).default("task"),
  estimate: issueEstimateSchema,
  assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
  labelIds: z.array(z.string().uuid("Invalid label ID")).optional(),
  // Create directly into a sprint (no-op when absent → backlog).
  sprintId: z.string().uuid("Invalid sprint ID").optional(),
  startDate: issueDateSchema,
  dueDate: issueDateSchema,
});

export const updateIssueSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Title must be at least 2 characters")
      .max(200, "Title must be at most 200 characters")
      .optional(),
    description: z
      .string()
      .max(10000, "Description must be at most 10000 characters")
      .nullable()
      .optional(),
    status: z.enum(ISSUE_STATUSES).optional(),
    priority: z.enum(ISSUE_PRIORITIES).optional(),
    type: z.enum(ISSUE_TYPES).optional(),
    estimate: issueEstimateSchema,
    assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
    labelIds: z.array(z.string().uuid("Invalid label ID")).optional(),
    startDate: issueDateSchema,
    dueDate: issueDateSchema,
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });

export const issueQuerySchema = z.object({
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  type: z.enum(ISSUE_TYPES).optional(),
  assigneeId: z.string().uuid("Invalid assignee ID").optional(),
  labelId: z.string().uuid("Invalid label ID").optional(),
  search: z
    .string()
    .trim()
    .max(200, "Search must be at most 200 characters")
    .optional(),
  // Inclusive due-date window: `dueAfter` keeps issues due on/after the given
  // instant, `dueBefore` keeps issues due on/before it. Combine for a range.
  dueAfter: z.string().datetime({ offset: true }).optional(),
  dueBefore: z.string().datetime({ offset: true }).optional(),
  // Inclusive estimate window: `estimateMin` keeps issues estimated at/above
  // it, `estimateMax` at/below it. Unset estimates never match a range.
  estimateMin: z.coerce.number().int().min(ESTIMATE_MIN).max(ESTIMATE_MAX).optional(),
  estimateMax: z.coerce.number().int().min(ESTIMATE_MIN).max(ESTIMATE_MAX).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type IssueQuery = z.infer<typeof issueQuerySchema>;

export const reorderIssuesSchema = z.object({
  status: z.enum(ISSUE_STATUSES),
  issueIds: z
    .array(z.string().uuid("Invalid issue ID"))
    .min(1, "At least one issue must be provided")
    .max(500, "Too many issues in one reorder"),
});

/**
 * Bulk issue operations (roadmap #11) — one admin-gated endpoint, a
 * discriminated action union so the client performs a single round-trip per
 * batch. `sprintId: null` moves issues to the backlog; `assigneeId: null`
 * unassigns. `labelIds` is replace semantics (the full desired set).
 */
export const bulkIssuesSchema = z.object({
  issueIds: z
    .array(z.string().uuid("Invalid issue ID"))
    .min(1, "At least one issue must be provided")
    .max(50, "At most 50 issues per bulk operation"),
  action: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("delete") }),
    z.object({
      kind: z.literal("assign"),
      assigneeId: z.string().uuid("Invalid assignee ID").nullable(),
    }),
    z.object({ kind: z.literal("status"), status: z.enum(ISSUE_STATUSES) }),
    z.object({ kind: z.literal("priority"), priority: z.enum(ISSUE_PRIORITIES) }),
    z.object({ kind: z.literal("type"), type: z.enum(ISSUE_TYPES) }),
    z.object({
      kind: z.literal("estimate"),
      estimate: z.coerce.number().int().min(ESTIMATE_MIN).max(ESTIMATE_MAX).nullable(),
    }),
    z.object({
      kind: z.literal("labels"),
      labelIds: z.array(z.string().uuid("Invalid label ID")).max(25),
    }),
    z.object({
      kind: z.literal("sprint"),
      sprintId: z.string().uuid("Invalid sprint ID").nullable(),
    }),
  ]),
});
export type BulkIssuesInput = z.infer<typeof bulkIssuesSchema>;
