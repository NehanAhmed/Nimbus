import { TESTIMONIALS } from "./data";
import { Avatar } from "./avatar";

export function Testimonials() {
  return (
    <section className="mx-auto max-w-[1160px] px-6 py-[88px]">
      <div className="mb-12">
        <p className="m-0 mb-3 font-sans text-[13px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          Testimonials
        </p>
        <h2 className="m-0 font-serif text-[clamp(28px,4vw,40px)] font-normal leading-[1.1] tracking-[-0.02em] text-ink">
          From teams who switched.
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {TESTIMONIALS.map((t) => (
          <div
            key={t.name}
            className="flex flex-col gap-6 rounded-xl border border-border bg-card p-7 transition-shadow duration-150 hover:shadow-[0_4px_20px_rgba(14,15,12,0.07)]"
          >
            <svg width="24" height="18" viewBox="0 0 24 18" fill="none" aria-hidden>
              <path
                d="M0 18 L0 10 C0 4 3 1 9 0 L10.5 2.5 C7 3.5 5.5 5.5 5.5 8 L8 8 L8 18 Z M14 18 L14 10 C14 4 17 1 23 0 L24 2.5 C20.5 3.5 19.5 5.5 19.5 8 L22 8 L22 18 Z"
                fill="#e3e3e3"
              />
            </svg>
            <p className="m-0 font-serif text-base font-normal italic leading-[1.65] text-ink-mid">
              &ldquo;{t.quote}&rdquo;
            </p>
            <div className="mt-auto flex items-center gap-3">
              <Avatar initials={t.initials} color={t.color} size={36} />
              <div>
                <p className="m-0 font-sans text-sm font-semibold text-ink">
                  {t.name}
                </p>
                <p className="m-0 font-sans text-[13px] text-ink-muted">{t.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
