import { z } from "zod";
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from "../constants.js";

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
  assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
  labelIds: z.array(z.string().uuid("Invalid label ID")).optional(),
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
    assigneeId: z.string().uuid("Invalid assignee ID").nullable().optional(),
    labelIds: z.array(z.string().uuid("Invalid label ID")).optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });

export const issueQuerySchema = z.object({
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  assigneeId: z.string().uuid("Invalid assignee ID").optional(),
  labelId: z.string().uuid("Invalid label ID").optional(),
  search: z
    .string()
    .trim()
    .max(200, "Search must be at most 200 characters")
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const reorderIssuesSchema = z.object({
  status: z.enum(ISSUE_STATUSES),
  issueIds: z
    .array(z.string().uuid("Invalid issue ID"))
    .min(1, "At least one issue must be provided")
    .max(500, "Too many issues in one reorder"),
});
