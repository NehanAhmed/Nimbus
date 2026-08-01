import type { Response } from "express";
import { env } from "../config.js";
import {
  ACCESS_TOKEN_EXPIRY,
  REFRESH_TOKEN_EXPIRY,
} from "@nimbus/types/constants.js";

interface CookieOptions {
  maxAge?: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: boolean | "lax" | "strict" | "none";
  path?: string;
  domain?: string;
  expires?: Date;
  signed?: boolean;
}

interface ResponseWithCookie extends Response {
  cookie(name: string, val: string, options?: CookieOptions): this;
  clearCookie(name: string, options?: CookieOptions): this;
}

function parseExpiry(expiry: string): number {
  const match = expiry.match(/^(\d+)([smhd])$/);
  if (!match) return 900000;
  const value = Number(match[1]);
  const unit = match[2] as string;
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60000,
    h: 3600000,
    d: 86400000,
  };
  return value * (multipliers[unit] ?? 60000);
}

const baseOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export const accessCookieOptions: CookieOptions = {
  ...baseOptions,
  maxAge: parseExpiry(ACCESS_TOKEN_EXPIRY),
};

export const refreshCookieOptions: CookieOptions = {
  ...baseOptions,
  maxAge: parseExpiry(REFRESH_TOKEN_EXPIRY),
  path: "/",
};

function withCookies(res: Response): ResponseWithCookie {
  return res as unknown as ResponseWithCookie;
}

export function setAuthCookies(
  response: Response,
  accessToken: string,
  refreshToken: string,
): void {
  withCookies(response).cookie("accessToken", accessToken, accessCookieOptions);
  withCookies(response).cookie(
    "refreshToken",
    refreshToken,
    refreshCookieOptions,
  );
}

export function setAccessCookie(response: Response, accessToken: string): void {
  withCookies(response).cookie("accessToken", accessToken, accessCookieOptions);
}

export function clearAuthCookies(response: Response): void {
  withCookies(response).clearCookie("accessToken", { path: "/" });
  withCookies(response).clearCookie("refreshToken", { path: "/" });
}
