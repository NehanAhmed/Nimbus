export function Tag({ label, color }: { label: string; color: string }) {
  return (
    <span
      style={{ background: color }}
      className="rounded-full px-2 py-0.5 font-sans text-[11px] font-medium tracking-[0.02em] text-ink-mid"
    >
      {label}
    </span>
  );
}
