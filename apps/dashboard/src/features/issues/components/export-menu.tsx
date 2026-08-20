import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileDownIcon, FileJsonIcon, FileTextIcon, FileSpreadsheetIcon } from "lucide-react";
import type { IssueCacheFilters } from "../../issues/queries/use-issues";
import { exportIssues, type ExportFormat } from "../../issues/api/issues-api";

interface ExportMenuProps {
  workspaceSlug: string;
  /** The board's currently active filters (control state, un-debounced). */
  filters: IssueCacheFilters;
}

const FORMATS: { format: ExportFormat; label: string; icon: typeof FileDownIcon }[] = [
  { format: "csv", label: "CSV", icon: FileSpreadsheetIcon },
  { format: "json", label: "JSON", icon: FileJsonIcon },
  { format: "markdown", label: "Markdown", icon: FileTextIcon },
];

/** Downloads the filtered issue set as CSV / JSON / Markdown. */
export function ExportMenu({ workspaceSlug, filters }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  async function handleExport(format: ExportFormat) {
    setExporting(format);
    try {
      await exportIssues(workspaceSlug, format, filters);
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Export failed",
      );
    } finally {
      setExporting(null);
      setOpen(false);
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <FileDownIcon className="size-4" aria-hidden="true" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Export filtered issues</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {FORMATS.map(({ format, label, icon: Icon }) => (
          <DropdownMenuItem
            key={format}
            onSelect={(event) => event.preventDefault()}
            disabled={exporting !== null}
            onClick={() => handleExport(format)}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
            {exporting === format && (
              <span className="ml-auto text-xs text-muted-foreground">…</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}