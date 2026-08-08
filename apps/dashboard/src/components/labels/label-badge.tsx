import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface LabelBadgeProps {
  name: string;
  color: string;
  className?: string;
}

/**
 * Renders a label as a dot + name pill. The dot carries the label's own hex
 * color — that is user data (stored per label in the DB), so it is applied
 * inline rather than as a Tailwind theme color.
 */
export function LabelBadge({ name, color, className }: LabelBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 font-normal text-muted-foreground", className)}
    >
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {name}
    </Badge>
  );
}
