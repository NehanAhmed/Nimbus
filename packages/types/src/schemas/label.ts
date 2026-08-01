import { z } from "zod";
import { LABEL_COLOR_PATTERN, LABEL_NAME_MAX_LENGTH } from "../constants.js";

export const createLabelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Label name is required")
    .max(
      LABEL_NAME_MAX_LENGTH,
      `Label name must be at most ${LABEL_NAME_MAX_LENGTH} characters`,
    ),
  color: z
    .string()
    .regex(LABEL_COLOR_PATTERN, "Color must be a hex code like #ff0000"),
});

export const updateLabelSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Label name is required")
      .max(
        LABEL_NAME_MAX_LENGTH,
        `Label name must be at most ${LABEL_NAME_MAX_LENGTH} characters`,
      )
      .optional(),
    color: z
      .string()
      .regex(LABEL_COLOR_PATTERN, "Color must be a hex code like #ff0000")
      .optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });
