import { Badge } from "@nimbus/ui/components/ui/badge";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";

export function PageHero({
  badge,
  title,
  description,
}: {
  badge: string;
  title: string;
  description: string;
}) {
  return (
    <section className="relative overflow-hidden pt-16 pb-14 lg:pt-24 lg:pb-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(70%_100%_at_50%_0%,oklch(0.5679_0.1824_254.27/0.06),transparent_70%)]"
      />
      <div
        className={`${container} relative flex flex-col items-center text-center`}
      >
        <Reveal>
          <Badge>{badge}</Badge>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-5 max-w-[20ch] font-heading text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.03em] text-ink">
            {title}
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mt-5 max-w-[58ch] text-base leading-[1.6] text-ink-muted lg:text-lg">
            {description}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
