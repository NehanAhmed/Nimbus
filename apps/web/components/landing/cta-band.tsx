export function CTABand() {
  return (
    <section className="border-y border-accent-dark bg-band">
      <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-8 px-6 py-20 text-center">
        <h2 className="m-0 max-w-[600px] font-serif text-[clamp(32px,5vw,52px)] font-normal leading-[1.08] tracking-[-0.02em] text-ink">
          Your team is already moving too fast for Jira.
        </h2>
        <p className="m-0 max-w-[440px] font-sans text-[17px] leading-[1.6] text-ink-mid">
          Nimbus takes five minutes to set up and zero ceremony to maintain. Start
          free, invite your team, ship.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a
            href="#"
            className="rounded-[10px] bg-ink px-8 py-[13px] font-sans text-[15px] font-semibold text-bg no-underline transition-opacity hover:opacity-85"
          >
            Start free — no card needed
          </a>
          <a
            href="#"
            className="rounded-[10px] border border-ink/30 px-6 py-[13px] font-sans text-[15px] font-medium text-ink no-underline transition-colors hover:border-ink"
          >
            Read the docs →
          </a>
        </div>
      </div>
    </section>
  );
}
