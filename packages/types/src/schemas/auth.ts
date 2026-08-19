import { z } from "zod";

// bcrypt only uses the first 72 bytes of a password; anything beyond is
// silently ignored, so cap at the bcrypt limit to avoid a false sense of
// security.
const MAX_PASSWORD_BYTES = 72;

const utf8ByteLength = (value: string): number =>
  new TextEncoder().encode(value).length;

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine(
    (value) => utf8ByteLength(value) <= MAX_PASSWORD_BYTES,
    "Password must be at most 72 bytes",
  );

export const emailSchema = z
  .string()
  .email("Invalid email address")
  .transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (value) => utf8ByteLength(value) <= MAX_PASSWORD_BYTES,
      "Password must be at most 72 bytes",
    ),
});

// Partial profile update — at least one of `name` or `email` must be provided.
export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name must be at most 100 characters")
      .optional(),
    email: emailSchema.optional(),
  })
  .refine((value) => value.name !== undefined || value.email !== undefined, {
    message: "Provide at least one of name or email to update",
    path: ["form"],
  });

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Current password is required")
    .refine(
      (value) => utf8ByteLength(value) <= MAX_PASSWORD_BYTES,
      "Current password must be at most 72 bytes",
    ),
  newPassword: passwordSchema,
});

// The one-time token is carried in the email link (`?token=…`). Bounded above
// so a garbage/oversized token is rejected at the schema layer instead of
// producing a needlessly expensive hash lookup.
export const authTokenSchema = z
  .string()
  .min(1, "Token is required")
  .max(512, "Token is invalid");

export const verifyEmailSchema = z.object({
  token: authTokenSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: authTokenSchema,
  newPassword: passwordSchema,
});

export const resendVerificationSchema = z.object({
  email: emailSchema,
});

export const userResponseSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  emailVerified: z.boolean(),
  emailVerifiedAt: z.date().nullable(),
  avatarUrl: z.string().url().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Base64 data-URL for an avatar upload (`data:image/png;base64,…`). The MIME
// allowlist plus the payload cap live here so oversized or non-image uploads
// never reach the image service; the decoded byte size is re-checked in the
// controller against the storage limit.
const DATA_URL_PATTERN =
  /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

export const avatarUploadSchema = z.object({
  image: z
    .string()
    .min(1, "Image is required")
    .max(5_242_880, "Image is too large")
    .regex(DATA_URL_PATTERN, "Image must be a base64 PNG, JPEG, WebP, or GIF"),
});
