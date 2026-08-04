import { cn } from "@nimbus/ui/lib/utils";

export function Avatar({
  initials,
  size = 20,
  className,
}: {
  initials: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-canvas-soft font-sans font-medium text-ink-muted ring-1 ring-hairline",
        className
      )}
    >
      <span style={{ fontSize: Math.max(9, size * 0.42) }}>{initials}</span>
    </span>
  );
}
