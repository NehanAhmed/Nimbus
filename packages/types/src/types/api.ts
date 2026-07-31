export type ApiResponse<T = undefined> = {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: unknown;
};
