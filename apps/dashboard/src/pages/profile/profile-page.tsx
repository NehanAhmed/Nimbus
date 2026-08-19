import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "@nimbus/types/schemas/auth.js";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  CalendarDaysIcon,
  EyeIcon,
  EyeOffIcon,
  ImagePlusIcon,
  KeyRoundIcon,
  LogOutIcon,
  MailCheckIcon,
  MailIcon,
  ShieldAlertIcon,
  Trash2Icon,
  UserRoundIcon,
} from "lucide-react";
import { useAuth } from "../../features/auth/auth-context";
import { useRemoveAvatar, useUploadAvatar } from "../../features/auth/queries/use-avatar";
import { useChangePassword } from "../../features/auth/queries/use-change-password";
import { useUpdateProfile } from "../../features/auth/queries/use-update-profile";
import { useResendVerification } from "../../features/auth/queries/use-resend-verification";
import { ApiError } from "../../lib/api";

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success("You've been logged out.");
      navigate("/auth/login", { replace: true });
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your account details and password.
        </p>
      </header>

      {user && <ProfileOverview user={user} />}

      <AvatarSettings />

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileDetailsForm />
        <ChangePasswordForm />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogOutIcon
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            Sign out
          </CardTitle>
          <CardDescription>
            Sign out of Nimbus on this device. Your workspaces will still be
            there when you come back.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            size="lg"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut && <Spinner className="size-4" />}
            Log out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

interface ProfileOverviewProps {
  user: UserResponse;
}

function ProfileOverview({ user }: ProfileOverviewProps) {
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const memberSince = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar size="lg" className="rounded-lg">
          {user.avatarUrl && (
            <AvatarImage src={user.avatarUrl} alt={user.name} />
          )}
          <AvatarFallback className="rounded-lg text-base">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="grid flex-1 gap-1">
          <p className="font-heading text-xl font-semibold tracking-tight">
            {user.name}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MailIcon className="size-3.5" aria-hidden="true" />
            {user.email}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-ink-faint">
            <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
            Member since {memberSince}
          </p>
        </div>
        {!user.emailVerified && <VerificationStatus email={user.email} />}
      </CardContent>
    </Card>
  );
}

/** Avatar upload/removal. Hidden file input feeds a base64 data URL to the API. */
function AvatarSettings() {
  const { user } = useAuth();
  const uploadMutation = useUploadAvatar();
  const removeMutation = useRemoveAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("Please choose a PNG, JPEG, WebP, or GIF image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Image must be 3 MB or smaller.");
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      await uploadMutation.mutateAsync({ image: dataUrl });
      toast.success("Avatar updated.");
    } catch (error) {
      handleUploadError(error);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleUploadError(error: unknown) {
    if (error instanceof ApiError && error.status === 503) {
      toast.error("Avatars are not configured on this server.");
      return;
    }
    if (error instanceof ApiError && error.status === 429) {
      toast.error("Too many uploads. Please try again in a minute.");
      return;
    }
    toast.error("Something went wrong. Please try again.");
  }

  async function handleRemove() {
    try {
      await removeMutation.mutateAsync();
      toast.success("Avatar removed.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  const isPending = uploadMutation.isPending || removeMutation.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserRoundIcon
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          Avatar
        </CardTitle>
        <CardDescription>
          A photo helps your teammates recognize you in comments, the members
          list, and on the board.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar size="lg" className="rounded-lg">
          {user.avatarUrl && (
            <AvatarImage src={user.avatarUrl} alt={user.name} />
          )}
          <AvatarFallback className="rounded-lg text-base">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
            onChange={(event) => handleFileSelected(event.target.files?.[0])}
          />
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadMutation.isPending ? (
              <Spinner className="size-4" />
            ) : (
              <ImagePlusIcon className="size-4" aria-hidden="true" />
            )}
            Upload new photo
          </Button>
          {user.avatarUrl && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isPending}
              onClick={handleRemove}
            >
              {removeMutation.isPending ? (
                <Spinner className="size-4" />
              ) : (
                <Trash2Icon className="size-4" aria-hidden="true" />
              )}
              Remove
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read the image file."));
    reader.readAsDataURL(file);
  });
}

/** Unverified-email banner with a resend action. */
function VerificationStatus({ email }: { email: string }) {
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
    <Alert className="sm:max-w-72 sm:justify-self-end">
      <ShieldAlertIcon className="size-4" aria-hidden="true" />
      <AlertDescription className="flex flex-col items-start gap-2">
        <span className="flex items-center gap-1.5 font-medium">
          {resent ? (
            <MailCheckIcon className="size-3.5" aria-hidden="true" />
          ) : (
            <ShieldAlertIcon className="size-3.5" aria-hidden="true" />
          )}
          {resent ? "Fresh link sent" : "Email not verified"}
        </span>
        <span className="text-xs">
          {resent
            ? "Check your inbox."
            : "Verify your email to sign in again after logging out."}
        </span>
        {!resent && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleResend}
            disabled={resendMutation.isPending}
          >
            {resendMutation.isPending && <Spinner className="size-3.5" />}
            Resend verification
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

interface ProfileFieldErrors {
  name?: string;
  email?: string;
}

function ProfileDetailsForm() {
  const { user } = useAuth();
  const updateProfileMutation = useUpdateProfile();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmitting = updateProfileMutation.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = updateProfileSchema.safeParse({ name, email });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: flattened.name?.[0],
        email: flattened.email?.[0],
      });
      return;
    }

    setFieldErrors({});

    try {
      const updated = await updateProfileMutation.mutateAsync(parsed.data);
      setName(updated.name);
      setEmail(updated.email);
      toast.success(
        updated.emailVerified
          ? "Profile updated."
          : "Profile updated. Please verify your new email address.",
      );
    } catch (error) {
      handleUpdateError(error);
    }
  }

  function handleUpdateError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 409) {
        setFormError("That name or email is already in use.");
        return;
      }
      if (error.status === 429) {
        setFormError("Too many requests. Please try again in a minute.");
        return;
      }
      if (error.status === 400) {
        setFieldErrors({
          name: error.fieldError("name"),
          email: error.fieldError("email"),
        });
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserRoundIcon
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          Profile details
        </CardTitle>
        <CardDescription>
          Your name and email are visible to other members of your workspaces.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={
                fieldErrors.name ? "profile-name-error" : undefined
              }
            />
            {fieldErrors.name && (
              <p id="profile-name-error" className="text-sm text-destructive">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "profile-email-error" : undefined
              }
            />
            {fieldErrors.email && (
              <p id="profile-email-error" className="text-sm text-destructive">
                {fieldErrors.email}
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
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface PasswordFieldErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

function ChangePasswordForm() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const changePasswordMutation = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<PasswordFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmitting = changePasswordMutation.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
    });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        currentPassword: flattened.currentPassword?.[0],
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
      await changePasswordMutation.mutateAsync(parsed.data);
      // The API revoked the session and cleared the auth cookies, so sign the
      // client out and bounce to the login page with a fresh session required.
      toast.success("Password changed. Please sign in again.");
      await logout();
      navigate("/auth/login", { replace: true });
    } catch (error) {
      handlePasswordError(error);
    }
  }

  function handlePasswordError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        setFieldErrors((previous) => ({
          ...previous,
          currentPassword: "Current password is incorrect.",
        }));
        return;
      }
      if (error.status === 400) {
        setFieldErrors({
          currentPassword: error.fieldError("currentPassword"),
          newPassword: error.fieldError("newPassword"),
        });
        return;
      }
      if (error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRoundIcon
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          Change password
        </CardTitle>
        <CardDescription>
          Use a strong password you don&apos;t use elsewhere. You&apos;ll be
          asked to sign in again after changing it.
        </CardDescription>
      </CardHeader>
      <CardContent>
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

          <PasswordField
            id="current-password"
            label="Current password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={setCurrentPassword}
            error={fieldErrors.currentPassword}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((visible) => !visible)}
          />

          <PasswordField
            id="new-password"
            label="New password"
            autoComplete="new-password"
            value={newPassword}
            onChange={setNewPassword}
            error={fieldErrors.newPassword}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((visible) => !visible)}
          />

          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={fieldErrors.confirmPassword}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((visible) => !visible)}
          />

          <Button
            type="submit"
            variant="pill"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting && <Spinner className="size-4" />}
            Update password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  showPassword: boolean;
  onTogglePassword: () => void;
}

function PasswordField({
  id,
  label,
  autoComplete,
  value,
  onChange,
  error,
  showPassword,
  onTogglePassword,
}: PasswordFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={showPassword ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="pr-10"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          onClick={onTogglePassword}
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
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
