import { useEffect, useRef, useState } from "react";

/**
 * A hotlinked product image: never proxied or stored. Lazy-loaded, sends no referrer,
 * fixed 4:3 frame, and falls back to a placeholder if the retailer's image fails.
 */
/**
 * A product's main picture and its others (SPEC 35.6): the main one large, the rest as thumbnails that show in its place.
 * One picture is just a ProductImage. Without JavaScript the main one shows.
 */
export function ProductPhotos({ main, more = [], alt, eager = false }: { main: string | null; more?: string[]; alt: string; eager?: boolean }) {
  const all = [...new Set([main, ...more].filter((u): u is string => !!u))];
  const [shown, setShown] = useState(0);
  if (all.length <= 1) return <ProductImage src={main ?? all[0] ?? null} alt={alt} eager={eager} />;
  const active = shown < all.length ? shown : 0;
  return (
    <div className="product-photos">
      <ProductImage key={all[active]} src={all[active]!} alt={alt} eager={eager} />
      <div className="photo-thumbs" role="group" aria-label={`${all.length} pictures`}>
        {all.map((u, i) => (
          <button key={u} type="button" aria-pressed={i === active} aria-label={`Picture ${i + 1} of ${all.length}`} onClick={() => setShown(i)}>
            <img src={u} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" width={44} height={44} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProductImage({ src, alt, eager = false }: { src: string | null; alt: string; eager?: boolean }) {
  const [failed, setFailed] = useState(!src);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // The image may have failed before hydration attached onError.
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <div className="product-img">
      {src && !failed && (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          width={400}
          height={300}
          onError={() => setFailed(true)}
        />
      )}
      {failed && (
        <div className="fallback" role="img" aria-label={src ? `${alt} (image unavailable)` : `${alt} (no image)`}>
          <svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true" className="opacity-60">
            <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h9.36a2.5 2.5 0 0 1 1.77.73l10.6 10.6a2.5 2.5 0 0 1 0 3.54l-9.36 9.36a2.5 2.5 0 0 1-3.54 0L4.73 17.63A2.5 2.5 0 0 1 4 15.86Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="10" cy="10" r="2" fill="currentColor" />
          </svg>
        </div>
      )}
    </div>
  );
}
