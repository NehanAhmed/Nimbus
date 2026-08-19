import { z } from "zod";
import { ISSUE_PRIORITIES, RECURRENCE_FREQUENCIES } from "../constants.js";

/**
 * A reusable issue template. When `recurrence` is set, the scheduler clones
 * the template into a new issue on `next_run_at` and advances it — the client
 * never sets `next_run_at` directly.
 */
export const createIssueTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Template name is required")
    .max(60, "Template name must be at most 60 characters"),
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
  priority: z.enum(ISSUE_PRIORITIES).default("none"),
  assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
  labelIds: z.array(z.string().uuid("Invalid label ID")).optional(),
  recurrence: z.enum(RECURRENCE_FREQUENCIES).default("none"),
});

export const updateIssueTemplateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Template name is required")
      .max(60, "Template name must be at most 60 characters")
      .optional(),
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
    priority: z.enum(ISSUE_PRIORITIES).optional(),
    assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
    labelIds: z.array(z.string().uuid("Invalid label ID")).optional(),
    recurrence: z.enum(RECURRENCE_FREQUENCIES).optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });