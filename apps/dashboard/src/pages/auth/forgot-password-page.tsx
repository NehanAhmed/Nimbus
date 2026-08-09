import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { emailSchema } from "@nimbus/types/schemas/auth.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { MailCheckIcon } from "lucide-react";
import { AuthLayout } from "../../components/auth/auth-layout";
import { useForgotPassword } from "../../features/auth/queries/use-forgot-password";
import { ApiError } from "../../lib/api";

export function ForgotPasswordPage() {
  const forgotMutation = useForgotPassword();

  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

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
      await forgotMutation.mutateAsync({ email: parsed.data });
      // The API always returns the same message (anti-enumeration), so the
      // success state is shown regardless of whether an account exists.
      setSent(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your account email and we'll send you a reset link."
      footer={
        <>
          Remembered it?{" "}
          <Link
            to="/auth/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <MailCheckIcon className="size-10 text-primary" aria-hidden="true" />
          <p className="font-heading text-lg font-semibold tracking-tight">
            Check your inbox
          </p>
          <p className="text-sm text-muted-foreground">
            If an account exists for that email, we&apos;ve sent a password
            reset link. It expires in 60 minutes.
          </p>
        </div>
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
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "forgot-email-error" : undefined}
            />
            {fieldError && (
              <p id="forgot-email-error" className="text-sm text-destructive">
                {fieldError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="pill"
            size="lg"
            disabled={forgotMutation.isPending}
          >
            {forgotMutation.isPending && <Spinner className="size-4" />}
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
