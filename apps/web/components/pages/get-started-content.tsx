import { Button } from "@nimbus/ui/components/ui/button";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";

const STEPS = [
  {
    title: "Clone the repository",
    body: "Grab the latest source from GitHub — the whole stack lives in one repo.",
    code: "git clone https://github.com/NehanAhmed/Nimbus.git",
  },
  {
    title: "Install dependencies",
    body: "Bun installs everything and pins it to a single, tested version.",
    code: "bun install",
  },
  {
    title: "Configure the environment",
    body: "Copy the template, then drop in your Postgres URL and JWT secrets.",
    code: "cp apps/api/.env.example apps/api/.env.local",
  },
  {
    title: "Apply the schema",
    body: "Drizzle pushes the tables straight to your database — no migration juggling.",
    code: "cd apps/api && bunx drizzle-kit push",
  },
  {
    title: "Start the stack",
    body: "Dev servers boot the web app and API together. Your board is live.",
    code: "turbo dev",
  },
];

const NEXT = [
  {
    title: "Explore the features",
    body: "See how the realtime board, roles, and search fit together.",
    href: "/features",
    cta: "View features",
  },
  {
    title: "See how it works",
    body: "Walk the four-step loop from empty workspace to shipped.",
    href: "/how-it-works",
    cta: "How it works",
  },
];

export function GetStartedContent() {
  return (
    <>
      <section className="py-20 lg:py-28">
        <div className={`${container} max-w-[760px]`}>
          <div className="flex flex-col gap-10">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={Math.min(index * 0.06, 0.3)}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
                  <div className="flex items-start gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-heading text-sm font-bold text-ink">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="pt-1">
                      <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-[52ch] text-[15px] leading-[1.6] text-ink-muted">
                        {step.body}
                      </p>
                    </div>
                  </div>
                  <code className="shrink-0 self-start rounded-md border border-hairline bg-canvas-soft px-3 py-2 font-mono text-[13px] text-ink-secondary lg:self-center">
                    {step.code}
                  </code>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-20 lg:pb-28">
        <div className={container}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {NEXT.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.07}>
                <div className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-7 transition-shadow duration-300 hover:shadow-soft">
                  <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                    {item.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">
                    {item.body}
                  </p>
                  <Button variant="pill-secondary" size="sm" asChild className="mt-3 w-fit">
                    <a href={item.href}>{item.cta}</a>
                  </Button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
