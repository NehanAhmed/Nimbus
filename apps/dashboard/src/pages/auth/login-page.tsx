import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { loginSchema } from "@nimbus/types/schemas/auth.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { AuthLayout } from "../../components/auth/auth-layout";
import { useAuth } from "../../features/auth/auth-context";
import { ApiError } from "../../lib/api";
import {
  buildJoinUrlFromContext,
  consumeAuthRedirect,
  consumeInviteContext,
  resolveAuthenticatedDestination,
} from "../../lib/redirect";

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await login(parsed.data);
      toast.success("Welcome back!");
      // Priority: invite context → stored auth redirect → default
      const joinUrl = buildJoinUrlFromContext();
      const destination = joinUrl ?? resolveAuthenticatedDestination(location);
      consumeAuthRedirect();
      consumeInviteContext();
      navigate(destination, { replace: true });
    } catch (error) {
      handleLoginError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleLoginError(error: unknown) {
    if (error instanceof ApiError) {
      // The API signals an unverified account via `details.code` (the top-level
      // `error` field is the human message). Route into the verify flow.
      const code =
        error.details && typeof error.details === "object"
          ? (error.details as { code?: unknown }).code
          : undefined;
      if (error.status === 403 && code === "EMAIL_NOT_VERIFIED") {
        // Preserve invite context for the verify-email page
        const joinUrl = buildJoinUrlFromContext();
        const verifyUrl = joinUrl
          ? `/auth/verify-email?email=${encodeURIComponent(email)}&redirect=${encodeURIComponent(joinUrl)}`
          : `/auth/verify-email?email=${encodeURIComponent(email)}`;
        navigate(verifyUrl);
        return;
      }
      if (error.status === 401) {
        setFormError("Invalid email or password.");
        return;
      }
      if (error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
        return;
      }
      if (error.status === 400) {
        setFieldErrors({
          email: error.fieldError("email"),
          password: error.fieldError("password"),
        });
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back to Nimbus."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            to="/auth/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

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
              autoComplete="current-password"
              placeholder="••••••••"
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

        <Button type="submit" variant="pill" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Spinner className="size-4" />}
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
