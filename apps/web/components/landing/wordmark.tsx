import Image from "next/image";
import { cn } from "@nimbus/ui/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex justify-center items-center gap-2", className)}>
      <Image
        src="/Logo-Black.svg"
        alt=""
        width={20}
        height={20}
        aria-hidden
      />
      <span className="font-heading text-lg font-bold tracking-tight text-ink">
        nimbus
      </span>
    </span>
  );
}
