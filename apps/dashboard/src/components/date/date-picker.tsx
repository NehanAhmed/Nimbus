import { useId, useState } from "react";
import { CalendarIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  calendarDayToIso,
  formatDay,
  isoToUtcDay,
} from "../../lib/dates";

interface DatePickerProps {
  /** The currently set day as a UTC-midnight ISO timestamp, or null. */
  value: string | null;
  /** `undefined` leaves the field unchanged; `null` clears it. */
  onChange: (value: string | null) => void;
  placeholder?: string;
  className?: string;
}

/**
 * A day-granular date picker: a button opens a calendar popover; picking a day
 * stores it as that day at 00:00 UTC (see `lib/dates.ts`). An explicit clear
 * button distinguishes "no date set" from an unset optional field.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Set date",
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const labelId = useId();

  const selectedDate = value ? new Date(`${isoToUtcDay(value)}T00:00:00Z`) : undefined;

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-labelledby={labelId}
            aria-haspopup="dialog"
            className="flex-1 justify-start gap-2 font-normal text-muted-foreground"
          >
            <CalendarIcon className="size-3.5" aria-hidden="true" />
            <span id={labelId}>{value ? formatDay(value) : placeholder}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => {
              if (date) onChange(calendarDayToIso(date));
              setOpen(false);
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label="Clear date"
          onClick={() => onChange(null)}
        >
          <XIcon className="size-3.5" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
