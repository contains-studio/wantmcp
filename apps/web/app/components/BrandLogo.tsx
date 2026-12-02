import type { Brand, BrandArtwork } from "~/lib/brands";

// Visible bounds as fractions of the original file (left, top, width, height).
// Each dark variant uses the same bounds as its light counterpart.
const inkBounds: Record<string, readonly [number, number, number, number]> = {
  "/brands/openai-blossom-on-light.svg": [.251, .251, .498, .498],
  "/brands/grok-bot-on-light.svg": [.038, .038, .924, .924],
  "/brands/wabi-mark-on-light.svg": [0, .191, 1, .624],
  "/brands/muse-mark.svg": [0, .16, 1, .68],
  "/brands/openclaw-on-light.svg": [.026, .084, .952, .76],
  "/brands/gemini-sparkle.svg": [.041, .041, .918, .918],
};

/** Fit the painted mark to one em while preserving the vendor's proportions. */
export function BrandArt({ art }: { art: BrandArtwork }) {
  const [left, top, inkWidth, inkHeight] = art.bounds ?? inkBounds[art.light] ?? [0, 0, 1, 1];
  const ratio = (art.width ?? 1) / (art.height ?? 1);
  const dark = art.dark ?? (art.monochrome ? art.light : undefined);
  const classes = ["brand-art", art.tile && "brand-logo-tile", art.monochrome && "brand-art-mono", art.tapered && "brand-art-tapered"].filter(Boolean).join(" ");
  const imageStyle = {
    width: `${100 / inkWidth}%`,
    height: `${100 / inkHeight}%`,
    left: `${-100 * left / inkWidth}%`,
    top: `${-100 * top / inkHeight}%`,
  };
  return (
    <span aria-hidden="true" className={classes} style={{ aspectRatio: ratio * inkWidth / inkHeight }}>
      <img src={art.light} alt="" width={art.width} height={art.height} className={dark ? "brand-logo-light" : undefined} style={imageStyle} decoding="async" />
      {dark && <img src={dark} alt="" width={art.width} height={art.height} className="brand-logo-dark" style={imageStyle} decoding="async" />}
    </span>
  );
}

export function BrandLogo({ brand, scale = 1 }: { brand: Brand; scale?: number }) {
  return (
    <span className="brand-lockup" style={{ fontSize: `${1.25 * scale}rem` }}>
      {brand.logo && <BrandArt art={brand.logo} />}
      {(!brand.logo || brand.logo.nameBeside) && <span>{brand.name}</span>}
    </span>
  );
}
