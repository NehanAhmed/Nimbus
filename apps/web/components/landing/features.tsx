import { Tag } from "./tag";

const FEATURES = [
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <rect x="1" y="1" width="20" height="20" rx="5" stroke="#b2c248" strokeWidth="1.5" />
        <rect x="4" y="5" width="4" height="12" rx="2" fill="#e5eab0" />
        <rect x="9" y="8" width="4" height="9" rx="2" fill="#b2c248" />
        <rect x="14" y="11" width="4" height="6" rx="2" fill="#e5eab0" />
      </svg>
    ),
    title: "Realtime Kanban Board",
    body: "Live cursor positions, instant card updates, and drag-and-drop reordering — all synced across every teammate's screen without a refresh.",
    tag: "Collaboration",
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <circle cx="11" cy="11" r="9.5" stroke="#b2c248" strokeWidth="1.5" />
        <circle cx="11" cy="7.5" r="2.5" stroke="#b2c248" strokeWidth="1.2" />
        <path d="M5 17.5 C5.5 14 8 12.5 11 12.5 C14 12.5 16.5 14 17 17.5" stroke="#b2c248" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M15.5 10.5 L17.5 10.5 M16.5 9.5 L16.5 11.5" stroke="#b2c248" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
    title: "Multi-tenant Workspaces & RBAC",
    body: "Complete tenant isolation at the data layer. Assign members, viewers, and admins with fine-grained role inheritance — no shared state, no leakage.",
    tag: "Infrastructure",
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <rect x="2" y="6" width="18" height="10" rx="3" stroke="#b2c248" strokeWidth="1.5" />
        <path d="M6 11 L9.5 11 M11 9 L11 13 M12.5 11 L16 11" stroke="#b2c248" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M7 3 L15 3" stroke="#e3e3e3" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M7 19 L15 19" stroke="#e3e3e3" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
    title: "JWT Auth with rotating refresh tokens",
    body: "Short-lived access tokens, cryptographically rotated refresh cycles, and automatic revocation on suspicious activity — secure by default.",
    tag: "Security",
  },
];

export function Features() {
  return (
    <section className="mx-auto max-w-[1160px] px-6 py-[88px]">
      <div className="mb-14">
        <p className="m-0 mb-3 font-sans text-[13px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          Features
        </p>
        <h2 className="m-0 max-w-[520px] font-serif text-[clamp(28px,4vw,40px)] font-normal leading-[1.1] tracking-[-0.02em] text-ink">
          Everything your team needs. Nothing it doesn&apos;t.
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="bg-card p-9 transition-colors duration-150 hover:bg-board"
          >
            <div className="mb-5">{f.icon}</div>
            <h3 className="m-0 mb-3 font-sans text-base font-semibold text-ink">
              {f.title}
            </h3>
            <p className="m-0 mb-5 font-sans text-sm leading-[1.65] text-ink-muted">
              {f.body}
            </p>
            <Tag label={f.tag} color="#e5eab0" />
          </div>
        ))}
      </div>
    </section>
  );
}
