import { Badge } from "@nimbus/ui/components/ui/badge";
import { container } from "./container";
import { Reveal } from "./reveal";
import { COMPARISONS } from "../pages/comparison-data";

export function CompareCard() {
  return (
    <section className="pb-20 lg:pb-28">
      <div className={container}>
        <Reveal>
          <div className="rounded-xl border border-hairline bg-card shadow-soft">
            <div className="px-8 pt-8 lg:px-12">
              <Badge>Compare</Badge>
              <h2 className="mt-4 max-w-[24ch] font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
                Nimbus vs the tools you are already paying for.
              </h2>
              <p className="mt-4 max-w-[58ch] text-base leading-[1.6] text-ink-muted">
                Honest, dated feature and pricing comparisons. If another tool
                is a better fit, the page says so.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-px bg-hairline md:grid-cols-3">
              {COMPARISONS.map((comparison, index) => (
                <Reveal
                  key={comparison.slug}
                  delay={Math.min(index * 0.06, 0.24)}
                >
                  <a
                    href={`/compare/${comparison.slug}`}
                    className="group flex h-full flex-col justify-between gap-6 bg-card p-8 transition-colors duration-200 hover:bg-canvas-soft lg:p-12"
                  >
                    <p className="font-heading text-[22px] font-bold leading-[1.25] tracking-[-0.015em] text-ink">
                      {comparison.competitor}
                    </p>
                    <p className="text-[15px] leading-[1.6] text-ink-muted">
                      {comparison.title}
                    </p>
                    <span className="inline-flex items-center gap-1.5 font-sans text-[15px] font-medium text-primary">
                      Read the comparison
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        aria-hidden
                        className="transition-transform duration-200 group-hover:translate-x-0.5"
                      >
                        <path
                          d="M3 11 L11 3 M5.5 3 H11 V8.5"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
