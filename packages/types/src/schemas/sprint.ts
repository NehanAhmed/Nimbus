import { z } from "zod";
import { SPRINT_GOAL_MAX_LENGTH, SPRINT_NAME_MAX_LENGTH } from "../constants.js";

/**
 * An ISO-8601 datetime for a sprint's start/end window. Nullable so a date can
 * be explicitly cleared on update; `null` and `undefined` are distinct (clear
 * vs. leave unchanged).
 */
const sprintDateSchema = z
  .string()
  .datetime({ offset: true, message: "Date must be an ISO-8601 datetime" })
  .nullable()
  .optional();

export const createSprintSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Sprint name is required")
    .max(
      SPRINT_NAME_MAX_LENGTH,
      `Sprint name must be at most ${SPRINT_NAME_MAX_LENGTH} characters`,
    ),
  goal: z
    .string()
    .trim()
    .max(
      SPRINT_GOAL_MAX_LENGTH,
      `Sprint goal must be at most ${SPRINT_GOAL_MAX_LENGTH} characters`,
    )
    .nullable()
    .optional(),
  startDate: sprintDateSchema,
  endDate: sprintDateSchema,
  // Activating a sprint deactivates the workspace's previously active one.
  isActive: z.boolean().optional().default(false),
});

export const updateSprintSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Sprint name is required")
      .max(
        SPRINT_NAME_MAX_LENGTH,
        `Sprint name must be at most ${SPRINT_NAME_MAX_LENGTH} characters`,
      )
      .optional(),
    goal: z
      .string()
      .trim()
      .max(
        SPRINT_GOAL_MAX_LENGTH,
        `Sprint goal must be at most ${SPRINT_GOAL_MAX_LENGTH} characters`,
      )
      .nullable()
      .optional(),
    startDate: sprintDateSchema,
    endDate: sprintDateSchema,
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });

/**
 * Issue membership batch ops. `issueIds` must be non-empty, unique, and within
 * a sane batch size — the same bounds as `reorderIssuesSchema`.
 */
const sprintIssueIdsSchema = z
  .array(z.string().uuid("Invalid issue ID"))
  .min(1, "At least one issue must be provided")
  .max(500, "Too many issues in one operation");

export const addSprintIssuesSchema = z
  .object({ issueIds: sprintIssueIdsSchema })
  .refine((data) => new Set(data.issueIds).size === data.issueIds.length, {
    message: "Issue IDs must be unique",
    path: ["issueIds"],
  });

export const removeSprintIssuesSchema = z
  .object({ issueIds: sprintIssueIdsSchema })
  .refine((data) => new Set(data.issueIds).size === data.issueIds.length, {
    message: "Issue IDs must be unique",
    path: ["issueIds"],
  });
