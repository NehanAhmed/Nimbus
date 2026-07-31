import type { Response } from "express";
import type { ApiResponse } from "@nimbus/types/types/api.js";

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = "Success",
  status = 200,
): Response => {
  return res.status(status).json({
    success: true,
    message,
    data,
  } satisfies ApiResponse<T>);
};

export const sendError = (
  res: Response,
  message = "Something went wrong",
  status = 500,
  details?: unknown,
): Response => {
  return res.status(status).json({
    success: false,
    message,
    error: message,
    ...(details !== undefined && { details }),
  } satisfies ApiResponse);
};
