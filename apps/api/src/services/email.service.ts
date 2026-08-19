import { Resend } from "resend";
import { env } from "../config.js";

/**
 * Thin wrapper around Resend. All email I/O lives here so the `resend` package
 * is never imported elsewhere. Two hard rules:
 *
 * - Sending must never fail the request. If the mail API is down the caller's
 *   flow (register, forgot-password) still succeeds; the user can use the
 *   resend endpoints.
 * - Never log tokens or PII. Errors are logged without the sensitive parts.
 */

let client: Resend | null = null;

function getClient(): Resend | null {
  if (env.RESEND_API_KEY) {
    client ??= new Resend(env.RESEND_API_KEY);
  }
  return client;
}

/** First origin from the comma-separated allowlist, used to build email links. */
function appOrigin(): string {
  const first = env.WEB_APP_ORIGIN.split(",")[0]?.trim();
  return first || "http://localhost:3000";
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Branded, minimal HTML with a plain-text fallback. */
function renderVerificationEmail(
  link: string,
): Pick<SendEmailInput, "html" | "text"> {
  const html = `
    <div style="font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1c1917;">
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">Hi there,</p>
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">
        Welcome to Nimbus. Please confirm your email address to finish creating your account.
      </p>
      <p style="margin: 24px 0;">
        <a href="${link}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">Verify email</a>
      </p>
      <p style="font-size: 12px; line-height: 1.6; color: #a8a29e;">
        This link expires in 24 hours. If you didn't create a Nimbus account, you can safely ignore this email.
      </p>
    </div>
  `;
  return {
    html,
    text: `Welcome to Nimbus. Confirm your email address to finish creating your account.\n\n${link}\n\nThis link expires in 24 hours. If you didn't create a Nimbus account, you can safely ignore this email.`,
  };
}

function renderPasswordResetEmail(
  link: string,
): Pick<SendEmailInput, "html" | "text"> {
  const html = `
    <div style="font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1c1917;">
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">Hi there,</p>
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">
        We received a request to reset your Nimbus password. Click below to choose a new one.
      </p>
      <p style="margin: 24px 0;">
        <a href="${link}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">Reset password</a>
      </p>
      <p style="font-size: 12px; line-height: 1.6; color: #a8a29e;">
        This link expires in 60 minutes. If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;
  return {
    html,
    text: `We received a request to reset your Nimbus password.\n\n${link}\n\nThis link expires in 60 minutes. If you didn't request this, you can safely ignore this email.`,
  };
}

/**
 * Sends an email. In development without a `RESEND_API_KEY` the rendered
 * content is logged to the console instead so local flows can be exercised
 * without an account. Never throws — failures are logged and swallowed.
 */
export async function sendEmail(input: SendEmailInput): Promise<void> {
  const resend = getClient();

  if (!resend) {
    if (env.NODE_ENV !== "production") {
      console.log(
        `[email][dev] To: ${input.to}\n[email][dev] Subject: ${input.subject}\n[email][dev] ${input.text}`,
      );
    } else {
      console.error("RESEND_API_KEY is missing; email not sent.");
    }
    return;
  }

  if (!env.EMAIL_FROM) {
    console.error("EMAIL_FROM is missing; email not sent.");
    return;
  }

  try {
    const { error } = await resend.emails.send({
      from: env.EMAIL_FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    if (error) {
      console.error("Email send failed:", error.message);
    }
  } catch (err) {
    console.error(
      "Email send threw:",
      err instanceof Error ? err.message : err,
    );
  }
}

/** Sends a one-time verification link for `POST /auth/verify-email`. */
export async function sendVerificationEmail(
  to: string,
  token: string,
): Promise<void> {
  const link = `${appOrigin()}/auth/verify-email?token=${encodeURIComponent(token)}`;
  const body = renderVerificationEmail(link);
  await sendEmail({
    to,
    subject: "Verify your Nimbus email",
    ...body,
  });
}

/** Sends a one-time reset link for `POST /auth/reset-password`. */
export async function sendPasswordResetEmail(
  to: string,
  token: string,
): Promise<void> {
  const link = `${appOrigin()}/auth/reset-password?token=${encodeURIComponent(token)}`;
  const body = renderPasswordResetEmail(link);
  await sendEmail({
    to,
    subject: "Reset your Nimbus password",
    ...body,
  });
}

function renderInviteEmail(
  link: string,
  workspaceName: string,
  inviterName: string,
  needsAccount: boolean,
): Pick<SendEmailInput, "html" | "text"> {
  const intro = needsAccount
    ? `You've been invited to join the "${workspaceName}" workspace on Nimbus. Create your password to get started.`
    : `You've been invited to join the "${workspaceName}" workspace on Nimbus.`;
  const buttonLabel = needsAccount ? "Accept invite" : "Join workspace";
  const html = `
    <div style="font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1c1917;">
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">Hi there,</p>
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">${intro}</p>
      <p style="font-size: 14px; line-height: 1.6; color: #44403c;">${inviterName} is waiting for you inside.</p>
      <p style="margin: 24px 0;">
        <a href="${link}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">${buttonLabel}</a>
      </p>
      <p style="font-size: 12px; line-height: 1.6; color: #a8a29e;">
        This link expires in ${Math.round(30 / 24)} day${needsAccount ? "" : "s"} and can only be used once. If you weren't expecting this invite, you can safely ignore this email.
      </p>
    </div>
  `;
  return {
    html,
    text: `${intro}\n\n${inviterName} is waiting for you inside.\n\n${link}\n\nThis link expires in 30 days and can only be used once. If you weren't expecting this invite, you can safely ignore this email.`,
  };
}

/**
 * Sends a workspace invite link. `needsAccount` flips the link target between
 * the accept-invite flow (provisioned account, sets a password) and the join
 * flow (existing account, one-click join). The link carries both the invite ID
 * and its one-time token, matching the format the dashboard uses for copied
 * share links.
 */
export async function sendWorkspaceInviteEmail(input: {
  to: string;
  inviteId: string;
  token: string;
  workspaceName: string;
  inviterName: string;
  needsAccount: boolean;
}): Promise<void> {
  const path = input.needsAccount ? "accept-invite" : "join";
  const link = `${appOrigin()}/${path}?inviteId=${encodeURIComponent(input.inviteId)}&token=${encodeURIComponent(input.token)}`;
  const body = renderInviteEmail(
    link,
    input.workspaceName,
    input.inviterName,
    input.needsAccount,
  );
  await sendEmail({
    to: input.to,
    subject: `You're invited to join ${input.workspaceName} on Nimbus`,
    ...body,
  });
}
