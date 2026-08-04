import { Avatar } from "./avatar";

export function PresenceChip() {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
      <div className="flex -space-x-1.5">
        <Avatar initials="PN" size={22} />
        <Avatar initials="MR" size={22} />
      </div>
      <p className="font-sans text-xs text-ink-muted">
        Priya and Marcus are viewing
      </p>
    </div>
  );
}
