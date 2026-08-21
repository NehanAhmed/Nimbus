import { useState, type FormEvent, useEffect } from "react";
import { Link, useLocation } from "react-router";
import { toast } from "sonner";
import { registerSchema } from "@nimbus/types/schemas/auth.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { EyeIcon, EyeOffIcon, MailCheckIcon } from "lucide-react";
import { AuthLayout } from "../../components/auth/auth-layout";
import { useAuth } from "../../features/auth/auth-context";
import { useResendVerification } from "../../features/auth/queries/use-resend-verification";
import { ApiError } from "../../lib/api";
import {
  readInviteContext,
  rememberInviteContext,
} from "../../lib/redirect";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterPage() {
  const { register } = useAuth();
  const location = useLocation();

  // Persist invite context from state.from (set by RequireAuth) so it survives
  // the register → verify-email → login chain.
  useEffect(() => {
    const from = (location.state as { from?: { search?: string } } | null)?.from;
    if (from?.search) {
      const params = new URLSearchParams(from.search);
      const inviteId = params.get("inviteId");
      const token = params.get("token");
      if (inviteId && token) {
        rememberInviteContext(inviteId, token);
      }
    }
    // Also check if invite context is already stored (e.g., from a direct visit)
    if (!readInviteContext()) {
      const params = new URLSearchParams(location.search);
      const inviteId = params.get("inviteId");
      const token = params.get("token");
      if (inviteId && token) {
        rememberInviteContext(inviteId, token);
      }
    }
  }, [location.state, location.search]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = registerSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: flattened.name?.[0],
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    if (password !== confirmPassword) {
      setFieldErrors((previous) => ({
        ...previous,
        confirmPassword: "Passwords do not match.",
      }));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      // Registration never signs the user in: the account is unverified, no
      // session is created, and the client must show the check-your-inbox
      // step. The `register` call resolves with the created user either way.
      const user = await register(parsed.data);
      setRegisteredEmail(user.email);
    } catch (error) {
      handleRegisterError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRegisterError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
        return;
      }
      if (error.status === 400) {
        const nameError = error.fieldError("name");
        const emailError = error.fieldError("email");
        const passwordError = error.fieldError("password");

        // A 400 with no field errors is the API's deliberate, anti-enumeration
        // response when an identity is already taken — surface a generic
        // message instead of revealing which field collided.
        if (!nameError && !emailError && !passwordError) {
          setFormError(
            "Couldn't create your account. If that email is already registered, sign in instead.",
          );
          return;
        }

        setFieldErrors({
          name: nameError,
          email: emailError,
          password: passwordError,
        });
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  return (
    <AuthLayout
      title={registeredEmail ? "Check your inbox" : "Create your account"}
      description={
        registeredEmail
          ? "We've sent a verification link to your email address."
          : "Start tracking issues with your team in minutes."
      }
      footer={
        <>
          Already have an account?{" "}
          <Link
            to={buildLoginUrlWithInviteContext()}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      {registeredEmail ? (
        <VerifiedEmailPanel email={registeredEmail} />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
          noValidate
        >
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "name-error" : undefined}
            />
            {fieldErrors.name && (
              <p id="name-error" className="text-sm text-destructive">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
            />
            {fieldErrors.email && (
              <p id="email-error" className="text-sm text-destructive">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-10"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "password-error" : undefined
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOffIcon className="size-4" aria-hidden="true" />
                ) : (
                  <EyeIcon className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="password-error" className="text-sm text-destructive">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "confirm-password-error"
                  : undefined
              }
            />
            {fieldErrors.confirmPassword && (
              <p
                id="confirm-password-error"
                className="text-sm text-destructive"
              >
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="pill"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Spinner className="size-4" />}
            Create account
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

function buildLoginUrlWithInviteContext(): string {
  const ctx = readInviteContext();
  if (!ctx) return "/auth/login";
  const joinUrl = `/join?inviteId=${encodeURIComponent(ctx.inviteId)}&token=${encodeURIComponent(ctx.token)}`;
  return `/auth/login?redirect=${encodeURIComponent(joinUrl)}`;
}

function VerifiedEmailPanel({ email }: { email: string }) {
  const resendMutation = useResendVerification();
  const [resent, setResent] = useState(false);

  async function handleResend() {
    try {
      await resendMutation.mutateAsync({ email });
      setResent(true);
      toast.success("We've sent you a new verification link.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 py-2 text-center">
      <MailCheckIcon className="size-10 text-primary" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">
        We sent a verification link to{" "}
        <span className="font-medium text-ink">{email}</span>. Open it to finish
        creating your account, then sign in.
      </p>
      {resent ? (
        <p className="text-sm text-muted-foreground">
          A fresh link is on its way. Check your inbox.
        </p>
      ) : (
        <Button
          variant="outline"
          onClick={handleResend}
          disabled={resendMutation.isPending}
        >
          {resendMutation.isPending && <Spinner className="size-4" />}
          Resend verification email
        </Button>
      )}
    </div>
  );
}
