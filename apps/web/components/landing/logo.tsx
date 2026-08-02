import { LogoMark } from "./logo-mark";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <a href="#" className="flex items-center gap-2 no-underline">
      <LogoMark size={size} />
      <span
        className="font-serif text-ink"
        style={{ fontSize: size === 28 ? 18 : 16, letterSpacing: "-0.01em" }}
      >
        Nimbus
      </span>
    </a>
  );
}
