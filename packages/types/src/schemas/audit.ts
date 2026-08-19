import { z } from "zod";

/** Query params for `GET /workspace/:workspaceId/audit` (offset pagination). */
export const auditQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
