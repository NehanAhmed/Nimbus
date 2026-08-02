export function Avatar({
  initials,
  color = "#e3e3e3",
  size = 24,
}: {
  initials: string;
  color?: string;
  size?: number;
}) {
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.4, background: color }}
      className="inline-flex flex-shrink-0 items-center justify-center rounded-full font-sans font-semibold text-ink-mid"
    >
      {initials}
    </span>
  );
}
