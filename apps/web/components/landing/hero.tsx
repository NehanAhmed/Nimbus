import { KanbanBoard } from "./kanban-board";

export function Hero() {
  return (
    <section className="mx-auto max-w-[1160px] px-6 pb-16 pt-20">
      <div className="mb-12 max-w-[680px]">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-[5px]">
          <span className="block size-[7px] rounded-full bg-accent" />
          <span className="font-sans text-[13px] font-medium text-ink-mid">
            Now in open beta — free for up to 5 members
          </span>
        </div>
        <h1 className="m-0 mb-6 font-serif text-[clamp(44px,7vw,76px)] font-normal leading-[1.05] tracking-[-0.02em] text-ink">
          Ship without the
          <br />
          <em className="italic text-accent-dark">ticket overhead.</em>
        </h1>
        <p className="m-0 mb-9 font-sans text-lg leading-[1.65] text-ink-muted">
          Nimbus is a realtime, multi-tenant issue tracker built for engineering
          teams who care about speed — not ceremony. Less config, more shipping.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="#"
            className="rounded-[10px] bg-accent px-7 py-3 font-sans text-[15px] font-semibold text-ink no-underline transition-colors hover:bg-accent-dark"
          >
            Start free
          </a>
          <a
            href="#"
            className="flex items-center gap-2 rounded-[10px] border border-border px-6 py-3 font-sans text-[15px] font-medium text-ink-mid no-underline transition-colors hover:border-accent"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
              <circle cx="8" cy="8" r="7" stroke="#292929" strokeWidth="1.2" />
              <path d="M6.5 5.5 L10.5 8 L6.5 10.5 Z" fill="#292929" />
            </svg>
            Watch demo
          </a>
        </div>
      </div>
      <KanbanBoard />
    </section>
  );
}
