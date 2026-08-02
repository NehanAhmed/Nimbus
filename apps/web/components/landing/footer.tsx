import { LogoMark } from "./logo-mark";

const FOOTER_LINKS = {
  Product: ["Features", "Changelog", "Roadmap", "Pricing"],
  Developers: ["Docs", "API Reference", "SDKs", "Status"],
  Company: ["About", "Blog", "Careers", "Security"],
};

const SOCIALS = [
  {
    name: "GitHub",
    path: "M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.2 11.39.6.1.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.54-1.38-1.33-1.75-1.33-1.75-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.23 1.84 1.23 1.07 1.84 2.8 1.3 3.49 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 013.01-.4c1.02.005 2.05.14 3.01.4 2.28-1.55 3.29-1.23 3.29-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.57C20.57 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z",
  },
  {
    name: "X",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
  {
    name: "Discord",
    path: "M20.317 4.37a19.79 19.79 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.74 19.74 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057c.003.02.012.04.028.054a19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.46-.63.875-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.1 13.1 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.3 12.3 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.84 19.84 0 006.002-3.03.077.077 0 00.028-.054c.5-5.177-.838-9.674-3.549-13.66a.06.06 0 00-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z",
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-[1160px] px-6 pb-9 pt-14">
        <div className="mb-12 grid grid-cols-2 gap-x-10 gap-y-8 md:grid-cols-[2fr_repeat(3,1fr)]">
          <div className="col-span-2 md:col-span-1">
            <a href="#" className="mb-3 flex items-center gap-2 no-underline">
              <LogoMark size={24} />
              <span className="font-serif text-base text-ink">Nimbus</span>
            </a>
            <p className="m-0 mb-5 max-w-[200px] font-sans text-[13px] leading-[1.6] text-ink-muted">
              Realtime issue tracking for teams who move fast.
            </p>
            <div className="flex gap-3">
              {SOCIALS.map((social) => (
                <a
                  key={social.name}
                  href="#"
                  aria-label={social.name}
                  className="text-ink-muted transition-colors duration-150 hover:text-ink"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d={social.path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>
          {Object.entries(FOOTER_LINKS).map(([group, items]) => (
            <div key={group}>
              <p className="m-0 mb-4 font-sans text-xs font-semibold uppercase tracking-[0.06em] text-ink">
                {group}
              </p>
              <div className="flex flex-col gap-2.5">
                {items.map((item) => (
                  <a
                    key={item}
                    href="#"
                    className="font-sans text-sm text-ink-muted no-underline transition-colors duration-150 hover:text-ink"
                  >
                    {item}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          <p className="m-0 font-sans text-[13px] text-ink-muted">
            © 2026 Nimbus, Inc. All rights reserved.
          </p>
          <div className="flex gap-5">
            {["Privacy", "Terms", "Cookies"].map((label) => (
              <a
                key={label}
                href="#"
                className="font-sans text-[13px] text-ink-muted no-underline transition-colors duration-150 hover:text-ink"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
