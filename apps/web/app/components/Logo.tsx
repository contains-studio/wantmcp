import type { AppIcon } from "~/lib/app-icon";
import { useRootData } from "~/lib/hooks";

/** WebKit can paint an external SVG with a light color scheme even on a dark page.
 *  Keep the three small strokes legible using the page's own color scheme. */
export function Handshake({ icon, size, className }: { icon: AppIcon; size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true" className={className}>
      <image href={`/icons/${icon}.svg`} width="128" height="128" />
      <path d="M64 16V7M52 20L47 13M76 20L81 13" stroke="light-dark(transparent, #fcf8ed)" strokeWidth="4.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The handshake chosen for this browser. The public mark stays fixed on shared cards. */
export function LogoMark() {
  const { icon } = useRootData();
  return <Handshake icon={icon} size={30} className="brand-mark" />;
}

export function BrandName() {
  return <span className="brand-name font-display font-extrabold tracking-[-0.055em] leading-none">ShareList</span>;
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <LogoMark />
      <BrandName />
    </span>
  );
}
