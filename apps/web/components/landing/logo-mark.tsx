export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden>
      <rect width="28" height="28" rx="7" fill="#b2c248" />
      <path
        d="M7 18 C7 12 10 9 14 9 C18 9 21 12 21 14.5 C21 17 19 19 16 19 L12 19"
        stroke="#0e0f0c"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="10" cy="19" r="1.5" fill="#0e0f0c" />
    </svg>
  );
}
