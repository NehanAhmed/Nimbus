import { LOGOS } from "./data";

export function LogoStrip() {
  return (
    <section className="border-y border-border bg-card">
      <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-5 px-6 py-7">
        <p className="m-0 font-sans text-[13px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          Trusted by teams who ship
        </p>
        <div className="flex flex-wrap items-center justify-center gap-9">
          {LOGOS.map((name) => (
            <span
              key={name}
              className="font-sans text-[15px] font-semibold tracking-[-0.01em] text-logo"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
