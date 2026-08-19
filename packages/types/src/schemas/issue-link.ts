import { z } from "zod";
import { ISSUE_LINK_TYPES } from "../constants.js";

export const createIssueLinkSchema = z.object({
  targetIssueId: z.string().uuid("Invalid issue ID"),
  type: z.enum(ISSUE_LINK_TYPES),
});

export type CreateIssueLinkInput = z.infer<typeof createIssueLinkSchema>;