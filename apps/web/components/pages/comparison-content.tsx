import { Badge } from "@nimbus/ui/components/ui/badge";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "../landing/container";
import { AccentDot } from "../landing/accent-dot";
import { Reveal } from "../landing/reveal";
import { FaqItem } from "../landing/faq-item";
import type { Comparison } from "./comparison-data";

const EYEBROW = "font-sans text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted";

const ACCENTS = [
  { dot: "bg-accent-sky", hover: "hover:border-accent-sky/50" },
  { dot: "bg-accent-purple", hover: "hover:border-accent-purple/50" },
  { dot: "bg-accent-pink", hover: "hover:border-accent-pink/50" },
  { dot: "bg-accent-orange", hover: "hover:border-accent-orange/50" },
  { dot: "bg-accent-teal", hover: "hover:border-accent-teal/50" },
  { dot: "bg-accent-green", hover: "hover:border-accent-green/50" },
] as const;

const FAQ_ACCENTS = [
  { accent: "bg-accent-sky", chipBg: "bg-accent-sky/25" },
  { accent: "bg-accent-purple", chipBg: "bg-accent-purple/25" },
  { accent: "bg-accent-pink", chipBg: "bg-accent-pink/25" },
  { accent: "bg-accent-orange", chipBg: "bg-accent-orange/25" },
  { accent: "bg-accent-teal", chipBg: "bg-accent-teal/25" },
  { accent: "bg-accent-green", chipBg: "bg-accent-green/25" },
];

export function ComparisonContent({ comparison }: { comparison: Comparison }) {
  const { competitor, rows, nimbusPricing, competitorPricing, nimbusFor, competitorFor, faq } =
    comparison;

  return (
    <>
      <section className="py-20 lg:py-28">
        <div className={container}>
          <Reveal className="max-w-[560px]">
            <Badge>Bottom line</Badge>
            <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Which should you pick?
            </h2>
            <p className="mt-4 text-base leading-[1.6] text-ink-muted">{comparison.verdict}</p>
            <p className="mt-6 font-sans text-[13px] text-ink-muted">
              Pricing and capabilities checked {comparison.updated}. We update this page when
              either product changes.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-hairline bg-canvas-soft py-20 lg:py-28">
        <div className={container}>
          <Reveal>
            <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Feature comparison
            </h2>
            <p className="mt-4 max-w-[560px] text-base leading-[1.6] text-ink-muted">
              The two tools answer the same question, realtime issue tracking, with very
              different answers. The table keeps it honest.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="mt-12 overflow-x-auto rounded-lg border border-hairline bg-card shadow-soft">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-hairline">
                    <th scope="col" className="w-[180px] px-5 py-4 align-top">
                      <span className={EYEBROW}>Criterion</span>
                    </th>
                    <th scope="col" className="px-5 py-4 align-top">
                      <span className={EYEBROW}>Nimbus</span>
                    </th>
                    <th scope="col" className="px-5 py-4 align-top">
                      <span className={EYEBROW}>{competitor}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.criterion} className="border-b border-hairline last:border-b-0">
                      <th
                        scope="row"
                        className="px-5 py-4 align-top font-sans text-sm font-semibold text-ink"
                      >
                        {row.criterion}
                      </th>
                      <td className="px-5 py-4 align-top font-sans text-sm leading-[1.6] text-ink-muted">
                        {row.nimbus}
                      </td>
                      <td className="px-5 py-4 align-top font-sans text-sm leading-[1.6] text-ink-muted">
                        {row.competitor}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 font-sans text-[13px] text-ink-muted">
              {competitor} details reflect the official pricing page, checked {comparison.updated}.
              Nimbus details reflect the current release.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className={container}>
          <Reveal>
            <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Pricing at a glance
            </h2>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Reveal>
              <div
                className={cn(
                  "flex h-full flex-col rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                  ACCENTS[0].hover
                )}
              >
                <AccentDot className={ACCENTS[0].dot} delay={0} />
                <p className={EYEBROW}>Nimbus</p>
                {nimbusPricing.map((tier) => (
                  <div key={tier.name} className="mt-4">
                    <p className="font-heading text-[28px] font-bold leading-[1.1] tracking-[-0.02em] text-ink">
                      {tier.price}
                    </p>
                    <p className="mt-3 text-[15px] leading-[1.6] text-ink-muted">{tier.note}</p>
                  </div>
                ))}
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div
                className={cn(
                  "flex h-full flex-col rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                  ACCENTS[1].hover
                )}
              >
                <AccentDot className={ACCENTS[1].dot} delay={0.3} />
                <p className={EYEBROW}>{competitor}</p>
                <div className="mt-4 flex flex-col gap-4">
                  {competitorPricing.map((tier) => (
                    <div key={tier.name}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-sans text-sm font-semibold text-ink">{tier.name}</p>
                        <p className="text-right font-heading text-[18px] font-bold tracking-[-0.01em] text-ink">
                          {tier.price}
                        </p>
                      </div>
                      <p className="mt-1 text-[13px] leading-[1.6] text-ink-muted">{tier.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="border-y border-hairline bg-canvas-soft py-20 lg:py-28">
        <div className={container}>
          <Reveal>
            <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Choose Nimbus if...
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {nimbusFor.map((item, index) => (
              <Reveal key={item.title} delay={Math.min(index * 0.05, 0.3)}>
                <div
                  className={cn(
                    "flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                    ACCENTS[index % ACCENTS.length]!.hover
                  )}
                >
                  <AccentDot
                    className={ACCENTS[index % ACCENTS.length]!.dot}
                    delay={index * 0.3}
                  />
                  <h3 className="font-heading text-[18px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                    {item.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className={container}>
          <Reveal>
            <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Choose {competitor} if...
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {competitorFor.map((item, index) => (
              <Reveal key={item.title} delay={Math.min(index * 0.05, 0.3)}>
                <div
                  className={cn(
                    "flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                    ACCENTS[index % ACCENTS.length]!.hover
                  )}
                >
                  <AccentDot
                    className={ACCENTS[index % ACCENTS.length]!.dot}
                    delay={index * 0.3}
                  />
                  <h3 className="font-heading text-[18px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                    {item.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-hairline py-20 lg:py-28">
        <div className={container}>
          <Reveal className="max-w-[640px]">
            <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Frequently asked questions
            </h2>
            <div className="mt-10 flex flex-col gap-4">
              {faq.map((item, index) => (
                <FaqItem
                  key={item.q}
                  index={index}
                  item={{
                    ...item,
                    ...FAQ_ACCENTS[index % FAQ_ACCENTS.length]!,
                  }}
                  defaultOpen={index === 0}
                />
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
