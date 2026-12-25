import { useRootData } from "~/lib/hooks";

/** The handshake chosen for this browser. The public mark stays fixed on shared cards. */
export function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  const { icon } = useRootData();
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true" className={className}>
      <image href={`/icons/${icon}.svg`} width="128" height="128" />
    </svg>
  );
}

export function BrandName({ className = "" }: { className?: string }) {
  return <span className={`font-display text-[1.12rem] font-extrabold tracking-[-0.055em] leading-none ${className}`}>ShareList</span>;
}

/** The mark and the name. `textClass` can hide the name on very narrow screens (the link keeps its label). */
export function Wordmark({ textClass = "" }: { textClass?: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <LogoMark size={24} />
      <BrandName className={textClass} />
    </span>
  );
}
