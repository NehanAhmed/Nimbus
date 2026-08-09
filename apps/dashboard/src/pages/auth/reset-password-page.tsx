import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { resetPasswordSchema } from "@nimbus/types/schemas/auth.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { CheckCircle2Icon, EyeIcon, EyeOffIcon, Link2Icon } from "lucide-react";
import { AuthLayout } from "../../components/auth/auth-layout";
import { useResetPassword } from "../../features/auth/queries/use-reset-password";
import { ApiError } from "../../lib/api";

interface FieldErrors {
  newPassword?: string;
  confirmPassword?: string;
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const resetMutation = useResetPassword();

  const token = searchParams.get("token");
  const hasToken = Boolean(token && token.length > 0);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [reset, setReset] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = resetPasswordSchema.safeParse({ token, newPassword });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        newPassword: flattened.newPassword?.[0],
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setFieldErrors((previous) => ({
        ...previous,
        confirmPassword: "Passwords do not match.",
      }));
      return;
    }

    setFieldErrors({});

    try {
      await resetMutation.mutateAsync(parsed.data);
      // The API revoked all sessions, so route to sign-in with the new password.
      setReset(true);
      toast.success("Password reset. Please sign in with your new password.");
    } catch (error) {
      handleResetError(error);
    }
  }

  function handleResetError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 400) {
        // The token was invalid/expired (the message is uniform) or the new
        // password reuses the current one.
        setFormError(error.message);
        return;
      }
      if (error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  if (!hasToken) {
    return (
      <AuthLayout
        title="Invalid reset link"
        description="We couldn't reset your password from this link."
      >
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <Link2Icon
            className="size-10 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm text-muted-foreground">
            This link is missing the reset code. Request a new one and try
            again.
          </p>
          <Button asChild variant="outline" className="mt-2">
            <Link to="/auth/forgot-password">Request a new link</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      description="Enter a strong password you don't use elsewhere."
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
      {reset ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2Icon
            className="size-10 text-primary"
            aria-hidden="true"
          />
          <p className="font-heading text-lg font-semibold tracking-tight">
            Password reset
          </p>
          <p className="text-sm text-muted-foreground">
            Your password has been updated. Sign in with your new password.
          </p>
          <Button asChild variant="pill" size="lg" className="mt-2">
            <Link to="/auth/login">Sign in</Link>
          </Button>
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
            <Label htmlFor="reset-password">New password</Label>
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="pr-10"
                aria-invalid={Boolean(fieldErrors.newPassword)}
                aria-describedby={
                  fieldErrors.newPassword ? "reset-password-error" : undefined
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
            {fieldErrors.newPassword && (
              <p id="reset-password-error" className="text-sm text-destructive">
                {fieldErrors.newPassword}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="reset-confirm-password">Confirm new password</Label>
            <Input
              id="reset-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "reset-confirm-password-error"
                  : undefined
              }
            />
            {fieldErrors.confirmPassword && (
              <p
                id="reset-confirm-password-error"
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
            disabled={resetMutation.isPending}
          >
            {resetMutation.isPending && <Spinner className="size-4" />}
            Reset password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
