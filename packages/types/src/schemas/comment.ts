import { z } from "zod";
import { COMMENT_MAX_LENGTH, COMMENT_MIN_LENGTH } from "../constants.js";

const commentBody = z
  .string()
  .trim()
  .min(COMMENT_MIN_LENGTH, "Comment must not be empty")
  .max(COMMENT_MAX_LENGTH, `Comment must be at most ${COMMENT_MAX_LENGTH} characters`);

export const createCommentSchema = z.object({
  body: commentBody,
  parentCommentId: z
    .string()
    .uuid("Invalid parent comment ID")
    .nullable()
    .optional(),
});

export const updateCommentSchema = z
  .object({
    body: commentBody,
  })
  .refine((data) => data.body !== undefined, {
    message: "At least one field must be provided",
  });

export const commentQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
