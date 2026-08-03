import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./components/theme-toggle";

const variants = [
  { variant: "default", label: "Default" },
  { variant: "secondary", label: "Secondary" },
  { variant: "outline", label: "Outline" },
  { variant: "ghost", label: "Ghost" },
  { variant: "destructive", label: "Destructive" },
  { variant: "link", label: "Link" },
] as const;

const sizes = ["xs", "sm", "default", "lg"] as const;

const upcomingComponents = [
  "Card",
  "Input",
  "Select",
  "Dialog",
  "Badge",
  "Avatar",
  "Tabs",
  "Toast",
  "Dropdown Menu",
  "Sheet",
  "Tooltip",
  "Skeleton",
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-primary" />
            <p className="text-sm font-semibold">Nimbus UI</p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-16">
        <section className="mb-16">
          <p className="mb-3 text-sm font-medium text-muted-foreground">
            Reusable component library
          </p>
          <h1 className="mb-4 text-4xl font-bold tracking-tight">
            Nimbus UI Playground
          </h1>
          <p className="max-w-xl text-muted-foreground">
            Build, preview and refine the shared components used across Nimbus
            apps. New primitives land here first, then are consumed by{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
              apps/web
            </code>{" "}
            and{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
              apps/docs
            </code>
            .
          </p>
        </section>

        <section className="mb-16">
          <h2 className="mb-2 text-lg font-semibold">Buttons</h2>
          <p className="mb-6 text-sm text-muted-foreground">Variants</p>
          <div className="flex flex-wrap items-center gap-3">
            {variants.map(({ variant, label }) => (
              <Button key={variant} variant={variant}>
                {label}
              </Button>
            ))}
          </div>
          <p className="mb-6 mt-10 text-sm text-muted-foreground">Sizes</p>
          <div className="flex flex-wrap items-center gap-3">
            {sizes.map(size => (
              <Button key={size} size={size}>
                Size {size}
              </Button>
            ))}
            <Button size="icon" aria-label="Icon only button">
              +
            </Button>
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold">Up next</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Components in the pipeline — scaffold them with{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
              bunx shadcn@latest add &lt;name&gt;
            </code>
            .
          </p>
          <div className="flex flex-wrap gap-2">
            {upcomingComponents.map(name => (
              <span
                key={name}
                className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground"
              >
                {name}
              </span>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto w-full max-w-4xl px-6 py-6 text-sm text-muted-foreground">
          @nimbus/ui — shared components for the Nimbus design system.
        </div>
      </footer>
    </div>
  );
}
