import { Badge } from "@nimbus/ui/components/ui/badge";
import { container } from "./container";
import { Reveal } from "./reveal";
import { FAQ_ITEMS } from "./faq-data";
import { FaqItem } from "./faq-item";
import { Stats } from "./stats";

export function FaqSection() {
  return (
    <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
      <div className={container}>
        <Stats />

        <Reveal className="mx-auto mt-20 max-w-[860px]">
          <Badge>FAQ</Badge>
          <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            Questions teams ask before switching.
          </h2>
          <p className="mt-4 text-base leading-[1.6] text-ink-muted">
            Straight answers about pricing, open source, and what Nimbus does —
            and what it deliberately does not.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 flex max-w-[860px] flex-col gap-4">
          {FAQ_ITEMS.map((item, index) => (
            <Reveal
              key={item.q}
              delay={Math.min(index * 0.04, 0.24)}
              y={14}
            >
              <FaqItem
                item={item}
                index={index}
                defaultOpen={index === 0}
              />
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12 text-center">
          <a
            href="/contact"
            className="inline-flex items-center gap-1.5 font-sans text-[15px] font-medium text-primary no-underline transition-opacity duration-150 hover:opacity-80"
          >
            Still curious? Ask us anything
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden
            >
              <path
                d="M3 11 L11 3 M5.5 3 H11 V8.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </Reveal>

        <p className="mt-14 text-center font-sans text-[13px] text-ink-muted">
          Last updated August 2026. Pricing and limits reflect the current
          release.
        </p>
      </div>
    </section>
  );
}
