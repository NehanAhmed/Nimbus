import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { generateWorkspaceInviteSchema } from "@nimbus/types/schemas/workspace.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  CheckIcon,
  CopyIcon,
  Link2Icon,
  MailCheckIcon,
  MailIcon,
} from "lucide-react";
import { ApiError } from "../../lib/api";
import type {
  InviteEmailResult,
  InviteTokenResult,
} from "../../features/workspaces/api/invites-api";
import { useCreateInvite } from "../../features/workspaces/queries/use-create-invite";

const EXPIRY_OPTIONS = [
  { label: "7 days", days: 7 },
  { label: "14 days", days: 14 },
  { label: "30 days", days: 30 },
] as const;

interface CreateInviteDialogProps {
  workspaceSlug: string;
  /** Only the owner may mint admin-role invites (mirrors the backend guard). */
  canCreateAdminInvite: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Builds an invite two ways: an email invite (the server provisions the
 * recipient account if needed and emails the one-time link — the dialog shows
 * a "sent" state) or a share link (the token is returned exactly once and is
 * shown inside the dialog for copying before it is closed).
 */
export function CreateInviteDialog({
  workspaceSlug,
  canCreateAdminInvite,
  open,
  onOpenChange,
}: CreateInviteDialogProps) {
  const createInviteMutation = useCreateInvite();

  const [role, setRole] = useState<"admin" | "member">("member");
  const [expiryDays, setExpiryDays] = useState<number>(7);
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<
    InviteTokenResult | InviteEmailResult | null
  >(null);
  const [copied, setCopied] = useState(false);
  const isSubmitting = createInviteMutation.isPending;

  const isEmailInvite = created !== null && "email" in created;

  const inviteLink = useMemo(
    () =>
      created && "token" in created
        ? `${window.location.origin}/join?inviteId=${created.inviteId}&token=${created.token}`
        : null,
    [created],
  );

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setFormError(null);
      setCreated(null);
      setCopied(false);
      setRole("member");
      setExpiryDays(7);
      setEmail("");
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = generateWorkspaceInviteSchema.safeParse({
      role,
      expiresAt: new Date(
        Date.now() + expiryDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
      email: email.trim() || undefined,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid invite details.");
      return;
    }

    try {
      const result = await createInviteMutation.mutateAsync({
        workspaceSlug,
        role: parsed.data.role,
        expiresAt: parsed.data.expiresAt,
        email: parsed.data.email,
      });
      setCreated(result);
      toast.success(
        "email" in result ? "Invite sent." : "Invite created.",
      );
    } catch (error) {
      handleCreateError(error);
    }
  }

  function handleCreateError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 403) {
        setFormError("Only the workspace owner can create admin invites.");
        return;
      }
      if (error.status === 409) {
        setFormError(
          "This person is already a member of the workspace.",
        );
        return;
      }
      if (error.status === 429) {
        setFormError("Too many requests. Please try again in a minute.");
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  async function handleCopy() {
    if (!inviteLink) return;
    const ok = await copyToClipboard(inviteLink);
    if (ok) {
      setCopied(true);
      toast.success("Invite link copied.");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Couldn't copy the link. Please select and copy it manually.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEmailInvite ? "Invite sent" : "Create invite"}
          </DialogTitle>
          <DialogDescription>
            {isEmailInvite
              ? `An invite link has been emailed to ${created.email}.`
              : "Invite someone by email or share a link. Invites can be revoked at any time."}
          </DialogDescription>
        </DialogHeader>

        {created && isEmailInvite ? (
          <div className="flex flex-col gap-4">
            <Alert variant="default">
              <MailCheckIcon aria-hidden="true" />
              <AlertDescription>
                {created.needsAccount
                  ? "They'll set a password and join from the email link."
                  : "They'll join from the email link with a single click."}
              </AlertDescription>
            </Alert>
          </div>
        ) : created && inviteLink ? (
          <div className="flex flex-col gap-4">
            <Alert variant="default">
              <Link2Icon aria-hidden="true" />
              <AlertDescription>
                This link contains a one-time token. Copy it now — it won&apos;t
                be shown again.
              </AlertDescription>
            </Alert>
            <div className="flex flex-col gap-2">
              <Label htmlFor="invite-link">Invite link</Label>
              <div className="flex gap-2">
                <Input
                  id="invite-link"
                  type="text"
                  readOnly
                  value={inviteLink}
                  onFocus={(event) => event.currentTarget.select()}
                  className="flex-1"
                />
                <Button type="button" variant="outline" onClick={handleCopy}>
                  {copied ? (
                    <CheckIcon className="text-primary" aria-hidden="true" />
                  ) : (
                    <CopyIcon aria-hidden="true" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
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
              <Label htmlFor="invite-email">Email (optional)</Label>
              <div className="relative">
                <MailIcon
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="invite-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="teammate@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="pl-9"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Leave empty to create a copyable share link instead.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Role</Label>
              <Select
                value={role}
                onValueChange={(value) => setRole(value as "admin" | "member")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  {canCreateAdminInvite && (
                    <SelectItem value="admin">Admin</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {canCreateAdminInvite
                  ? "Admins can manage members and settings."
                  : "Only the owner can invite admins."}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Expires in</Label>
              <Select
                value={String(expiryDays)}
                onValueChange={(value) => setExpiryDays(Number(value))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPIRY_OPTIONS.map((option) => (
                    <SelectItem key={option.days} value={String(option.days)}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="pill" disabled={isSubmitting}>
                {isSubmitting && <Spinner className="size-4" />}
                Send invite
              </Button>
            </DialogFooter>
          </form>
        )}

        {created && (
          <DialogFooter className="sm:justify-end">
            <Button variant="pill" onClick={() => handleOpenChange(false)}>
              Done
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}