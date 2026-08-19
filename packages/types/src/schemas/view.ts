import { z } from "zod";
import {
  ESTIMATE_MAX,
  ESTIMATE_MIN,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from "../constants.js";

export const VIEW_NAME_MAX_LENGTH = 80;

/**
 * The filter set a saved view applies to the issue list. Mirrors
 * `issueQuerySchema`'s filter fields — deliberately WITHOUT `limit`/`offset`
 * (pagination is a UI concern) and WITHOUT a sprint `scope` (a saved view is
 * workspace-wide). An empty object means "no filters".
 */
export const viewFiltersSchema = z.object({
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
});
export type ViewFilters = z.infer<typeof viewFiltersSchema>;

export const createViewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "View name is required")
    .max(
      VIEW_NAME_MAX_LENGTH,
      `View name must be at most ${VIEW_NAME_MAX_LENGTH} characters`,
    ),
  /** Shared views are visible to every workspace member; others are private. */
  shared: z.boolean().default(false),
  filters: viewFiltersSchema.default({}),
});

export const updateViewSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "View name is required")
      .max(
        VIEW_NAME_MAX_LENGTH,
        `View name must be at most ${VIEW_NAME_MAX_LENGTH} characters`,
      )
      .optional(),
    shared: z.boolean().optional(),
    filters: viewFiltersSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });