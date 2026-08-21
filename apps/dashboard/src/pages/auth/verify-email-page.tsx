import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  Link2Icon,
  MailCheckIcon,
} from "lucide-react";
import { verifyEmailSchema, emailSchema } from "@nimbus/types/schemas/auth.js";
import { AuthLayout } from "../../components/auth/auth-layout";
import { verifyEmail } from "../../features/auth/api/auth-api";
import { useResendVerification } from "../../features/auth/queries/use-resend-verification";
import { ApiError } from "../../lib/api";
import {
  readInviteContext,
  rememberInviteContext,
} from "../../lib/redirect";

/**
 * `POST /auth/verify-email` consumer. Reads the one-time `token` from the email
 * link and verifies the account as soon as the page mounts, then offers a
 * "sign in" path. Invalid, expired, or already-used links render a resend form.
 *
 * The verification request is fired directly (not via a React Query mutation)
 * for the same reason the join page does: a mutation fired from a mount effect
 * gets stuck in `pending` under StrictMode (TanStack Query #5341 / #8512).
 */
type VerifyStatus = "idle" | "pending" | "success" | "error";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const attemptedRef = useRef(false);
  const [status, setStatus] = useState<VerifyStatus>("idle");
  const [showResend, setShowResend] = useState(false);
  const prefilledEmail = searchParams.get("email") ?? "";

  // If a redirect URL was passed (e.g., from login page after unverified email),
  // extract invite context and persist it so the join can proceed after sign-in.
  const redirect = searchParams.get("redirect");
  if (redirect) {
    try {
      const url = new URL(redirect, window.location.origin);
      const inviteId = url.searchParams.get("inviteId");
      const token = url.searchParams.get("token");
      if (inviteId && token) {
        rememberInviteContext(inviteId, token);
      }
    } catch {
      // Invalid redirect URL; ignore
    }
  }

  const parsed = verifyEmailSchema.safeParse({
    token: searchParams.get("token"),
  });

  useEffect(() => {
    if (!parsed.success || attemptedRef.current) return;
    attemptedRef.current = true;
    setStatus("pending");
    verifyEmail(parsed.data)
      .then(() => {
        setStatus("success");
        toast.success("Email verified. You can sign in now.");
      })
      .catch(() => {
        setStatus("error");
        setShowResend(true);
      });
    // Fire once per page load; StrictMode double-mount is guarded by the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let content: ReactNode;

  if (!parsed.success) {
    content = <InvalidLinkPanel />;
  } else if (status === "pending") {
    content = (
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <Spinner className="size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Verifying your email&hellip;
        </p>
      </div>
    );
  } else if (status === "success") {
    content = (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <CheckCircle2Icon className="size-10 text-primary" aria-hidden="true" />
        <p className="font-heading text-lg font-semibold tracking-tight">
          Email verified
        </p>
        <p className="text-sm text-muted-foreground">
          Your account is ready. Sign in to continue.
        </p>
<Button asChild variant="pill" size="lg" className="mt-2">
        <Link to={buildLoginUrlWithInviteContext()}>Sign in</Link>
      </Button>
      </div>
    );
  } else {
    content = (
      <div className="flex flex-col gap-4 py-1">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertCircleIcon
            className="size-10 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="font-heading text-lg font-semibold tracking-tight">
            This link has expired
          </p>
          <p className="text-sm text-muted-foreground">
            Verification links are single-use and expire after 24 hours. Request
            a fresh one below.
          </p>
        </div>
        {showResend && <ResendVerificationForm initialEmail={prefilledEmail} />}
      </div>
    );
  }

  return (
    <AuthLayout
      title="Verify your email"
      description="Confirm your address to finish setting up your account."
      footer={
        <>
          Already verified?{" "}
          <Link
            to={buildLoginUrlWithInviteContext()}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      {content}
    </AuthLayout>
  );
}

function InvalidLinkPanel() {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <Link2Icon className="size-10 text-muted-foreground" aria-hidden="true" />
      <p className="font-heading text-lg font-semibold tracking-tight">
        Invalid verification link
      </p>
      <p className="text-sm text-muted-foreground">
        This link is missing the verification code. Check the email we sent you.
      </p>
      <Button asChild variant="outline" className="mt-2">
        <Link to="/auth/login">Go to sign in</Link>
      </Button>
    </div>
  );
}

function ResendVerificationForm({
  initialEmail = "",
}: {
  initialEmail?: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const resendMutation = useResendVerification();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setFieldError("Enter a valid email address");
      return;
    }

    setFieldError(undefined);
    try {
      await resendMutation.mutateAsync({ email: parsed.data });
      setSent(true);
      toast.success(
        "If that account needs verification, we've sent a new link.",
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <MailCheckIcon className="size-8 text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          Check your inbox for a fresh verification link.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="verify-email">Email</Label>
        <Input
          id="verify-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? "verify-email-error" : undefined}
        />
        {fieldError && (
          <p id="verify-email-error" className="text-sm text-destructive">
            {fieldError}
          </p>
        )}
      </div>
      <Button
        type="submit"
        variant="pill"
        size="lg"
        disabled={resendMutation.isPending}
      >
        {resendMutation.isPending && <Spinner className="size-4" />}
        Resend verification email
      </Button>
    </form>
  );
}

function buildLoginUrlWithInviteContext(): string {
  const ctx = readInviteContext();
  if (!ctx) return "/auth/login";
  const joinUrl = `/join?inviteId=${encodeURIComponent(ctx.inviteId)}&token=${encodeURIComponent(ctx.token)}`;
  return `/auth/login?redirect=${encodeURIComponent(joinUrl)}`;
}
