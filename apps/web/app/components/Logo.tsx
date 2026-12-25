import { useRootData } from "~/lib/hooks";

/** The handshake chosen for this browser. The public mark stays fixed on shared cards. */
export function LogoMark() {
  const { icon } = useRootData();
  return (
    <svg width="30" height="30" viewBox="0 0 128 128" aria-hidden="true" className="brand-mark">
      <image href={`/icons/${icon}.svg`} width="128" height="128" />
    </svg>
  );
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
