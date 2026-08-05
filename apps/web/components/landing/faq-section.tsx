import { Badge } from "@nimbus/ui/components/ui/badge";
import { container } from "./container";
import { Reveal } from "./reveal";
import { FAQ_ITEMS, STATS } from "./faq-data";

export function FaqSection() {
  return (
    <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
      <div className={container}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={Math.min(index * 0.05, 0.3)}>
              <div className="flex h-full flex-col gap-1.5 rounded-lg border border-hairline bg-card px-7 py-6">
                <p className="font-heading text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-ink">
                  {stat.value}
                </p>
                <p className="text-[13px] leading-[1.5] text-ink-muted">
                  {stat.label}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mx-auto mt-20 max-w-[720px]">
          <Badge>FAQ</Badge>
          <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            Questions teams ask before switching.
          </h2>
          <p className="mt-4 text-base leading-[1.6] text-ink-muted">
            Straight answers about pricing, open source, and what Nimbus does —
            and what it deliberately does not.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 flex max-w-[720px] flex-col gap-8">
          {FAQ_ITEMS.map((item, index) => (
            <Reveal key={item.q} delay={Math.min(index * 0.04, 0.28)}>
              <div>
                <h3 className="font-sans text-[17px] font-semibold text-ink">
                  {item.q}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.7] text-ink-muted">
                  {item.a}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="mt-14 text-center font-sans text-[13px] text-ink-muted">
          Last updated August 2026. Pricing and limits reflect the current
          release.
        </p>
      </div>
    </section>
  );
}
