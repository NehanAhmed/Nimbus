import { HOW_STEPS } from "./data";

export function HowItWorks() {
  return (
    <section className="border-y border-border bg-card">
      <div className="mx-auto max-w-[1160px] px-6 py-[88px]">
        <div className="mb-14">
          <p className="m-0 mb-3 font-sans text-[13px] font-medium uppercase tracking-[0.06em] text-ink-muted">
            How it works
          </p>
          <h2 className="m-0 font-serif text-[clamp(28px,4vw,40px)] font-normal leading-[1.1] tracking-[-0.02em] text-ink">
            Up and running in minutes.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {HOW_STEPS.map((step, i) => (
            <div key={step.step} className="relative">
              <div className="mb-5 flex items-start gap-5">
                <span className="shrink-0 font-serif text-[40px] font-normal leading-none text-border">
                  {step.step}
                </span>
                {i < HOW_STEPS.length - 1 && (
                  <span className="absolute left-12 right-[-24px] top-6 hidden h-px bg-border md:block" />
                )}
              </div>
              <h3 className="m-0 mb-2.5 font-sans text-[17px] font-semibold text-ink">
                {step.title}
              </h3>
              <p className="m-0 font-sans text-sm leading-[1.65] text-ink-muted">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
