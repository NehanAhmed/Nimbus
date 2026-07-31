import { z } from "zod";

export const workspaceSchema = z.object({
    name:z.string().min(2, "Name is required").max(40, "Name must be at most 40 characters"),
});