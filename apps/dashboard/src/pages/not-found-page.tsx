import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CompassIcon, HomeIcon, RefreshCwIcon } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
        aria-hidden="true"
      >
        <CompassIcon className="size-6" />
      </div>

      <Badge>404</Badge>

      <div className="flex max-w-sm flex-col items-center gap-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Page not found
        </h1>
        <p className="text-sm/relaxed text-muted-foreground">
          Sorry, we couldn&apos;t find the page you&apos;re looking for. It might have
          been moved or doesn&apos;t exist.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild variant="pill" size="lg">
          <Link to="/">
            <HomeIcon className="size-4" aria-hidden="true" />
            Go to dashboard
          </Link>
        </Button>
        <Button
          type="button"
          variant="pill-secondary"
          size="lg"
          onClick={() => window.location.reload()}
        >
          <RefreshCwIcon className="size-4" aria-hidden="true" />
          Reload page
        </Button>
      </div>
    </div>
  );
}
