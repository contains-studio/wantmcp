import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Map as MapLibreMap, MapMouseEvent, Marker } from "maplibre-gl";
import {
  clusterSpots,
  mainGroup,
  round6,
  type PlaceCluster,
  type PlaceItemLike,
  type PlaceKind,
  type PlaceSpot,
} from "~/lib/places";

const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";
const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";

const KIND_SVG_PATHS: Record<PlaceKind, string> = {
  eat: '<path d="M7 3v7a2 2 0 0 1-2 2v9M5 3v4M9 3v4M15 3v18M15 3c2.5 0 4 2.2 4 5s-1.5 4-4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  drink: '<path d="M5 8h10v6a5 5 0 0 1-10 0V8ZM15 9.5h2a2 2 0 0 1 0 4h-2M7 4v1.5M11 4v1.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  see: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="15.2 8.8 13.3 13.3 8.8 15.2 10.7 10.7" fill="currentColor"/>',
  shop: '<path d="M6 8.5h12l-1 11.5H7L6 8.5ZM9 8.5V7a3 3 0 0 1 6 0v1.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  stay: '<path d="M4 17V9.5a2 2 0 0 1 2-2h4.5v5H20V17M4 14.5h16M7.5 10.5h.01" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  pin: '<circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
};

const CHECK_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5.5 12.5 10 17l8.5-9.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function PlaceKindIcon({ kind, className = "" }: { kind: PlaceKind; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`map-kind-svg ${className}`} aria-hidden="true" focusable="false">
      {kind === "eat" && (
        <path
          d="M7 3v7a2 2 0 0 1-2 2v9M5 3v4M9 3v4M15 3v18M15 3c2.5 0 4 2.2 4 5s-1.5 4-4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === "drink" && (
        <path
          d="M5 8h10v6a5 5 0 0 1-10 0V8ZM15 9.5h2a2 2 0 0 1 0 4h-2M7 4v1.5M11 4v1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === "see" && (
        <>
          <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <polygon points="15.2 8.8 13.3 13.3 8.8 15.2 10.7 10.7" fill="currentColor" />
        </>
      )}
      {kind === "shop" && (
        <path
          d="M6 8.5h12l-1 11.5H7L6 8.5ZM9 8.5V7a3 3 0 0 1 6 0v1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === "stay" && (
        <path
          d="M4 17V9.5a2 2 0 0 1 2-2h4.5v5H20V17M4 14.5h16M7.5 10.5h.01"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === "pin" && <circle cx="12" cy="12" r="3.5" fill="currentColor" />}
    </svg>
  );
}

function detectDark(fixedDark?: boolean): boolean {
  if (fixedDark) return true;
  if (typeof document === "undefined") return false;
  const dt = document.documentElement.dataset.theme;
  if (dt === "dark") return true;
  if (dt === "light") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function supportsWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function hidePoiLayers(map: MapLibreMap) {
  try {
    const layers = map.getStyle()?.layers ?? [];
    for (const layer of layers) {
      if (layer.type === "symbol" && /(poi|transit_stop|shop)/i.test(layer.id)) {
        map.setLayoutProperty(layer.id, "visibility", "none");
      }
    }
  } catch {
    // Style may still be loading; ignore safely.
  }
}

function buildMarkerElement<T extends PlaceItemLike>(
  cluster: PlaceCluster<T>,
  selectedId: string | null,
  onSelect: (id: string) => void,
  onZoomCluster: (spots: PlaceSpot<T>[]) => void,
): HTMLElement {
  if (cluster.kind === "cluster") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-cluster-coin";
    btn.setAttribute("aria-label", `${cluster.spots.length} places in this area — zoom in`);
    const disc = document.createElement("span");
    disc.className = "map-cluster-disc";
    disc.textContent = String(cluster.spots.length);
    btn.appendChild(disc);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      onZoomCluster(cluster.spots);
    });
    return btn;
  }

  const { spot } = cluster;
  const isSelected = spot.id === selectedId;
  const wrap = document.createElement("div");
  wrap.className = `map-pin-wrap${isSelected ? " is-selected" : ""}`;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "map-coin";
  btn.setAttribute("aria-label", `${spot.item.text}${spot.done ? " (been there)" : ""}`);
  btn.setAttribute("aria-pressed", isSelected ? "true" : "false");

  const disc = document.createElement("span");
  disc.className = `map-coin-disc${spot.done ? " is-done" : ""}${spot.done && spot.coverPhoto ? " is-photo" : ""}${isSelected ? " is-selected" : ""}`;
  disc.setAttribute("aria-hidden", "true");

  if (spot.done && spot.coverPhoto) {
    const img = document.createElement("img");
    img.src = spot.coverPhoto.url;
    img.alt = "";
    img.className = "map-coin-photo";
    img.decoding = "async";
    disc.appendChild(img);

    const badge = document.createElement("span");
    badge.className = "map-coin-badge";
    badge.innerHTML = CHECK_SVG;
    disc.appendChild(badge);
  } else if (spot.done) {
    const glyph = document.createElement("span");
    glyph.className = "map-coin-icon";
    glyph.innerHTML = CHECK_SVG;
    disc.appendChild(glyph);
  } else {
    const glyph = document.createElement("span");
    glyph.className = "map-coin-icon";
    glyph.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">${KIND_SVG_PATHS[spot.kind]}</svg>`;
    disc.appendChild(glyph);
  }

  btn.appendChild(disc);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onSelect(spot.id);
  });
  wrap.appendChild(btn);

  if (isSelected) {
    const pill = document.createElement("span");
    pill.className = "map-pin-label";
    pill.textContent = spot.item.text;
    wrap.appendChild(pill);
  }

  return wrap;
}

export interface MapCanvasProps<T extends PlaceItemLike> {
  spots: PlaceSpot<T>[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  userLocation?: { lat: number; lng: number } | null;
  userLocationSeq?: number;
  onRequestLocation?: () => void;
  locationBusy?: boolean;
  locationError?: string | null;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
  onCenterChange?: (center: { lat: number; lng: number }) => void;
  preview?: boolean;
  thumbnail?: boolean;
  fixedDark?: boolean;
}

export function MapCanvas<T extends PlaceItemLike>({
  spots,
  selectedId,
  onSelect,
  userLocation = null,
  userLocationSeq = 0,
  onRequestLocation,
  locationBusy = false,
  locationError = null,
  pickMode = false,
  pickedCoords = null,
  onPickCoords,
  onCenterChange,
  preview = false,
  thumbnail = false,
  fixedDark = false,
}: MapCanvasProps<T>) {
  const staticOnly = preview || thumbnail;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const runtimeRef = useRef<typeof import("./MapLibreRuntime") | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const userMarkerRef = useRef<Marker | null>(null);
  const pickMarkerRef = useRef<Marker | null>(null);
  const initialFitDoneRef = useRef(false);
  const lastCenteredLocSeqRef = useRef(0);

  const [hydrated, setHydrated] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [fitAll, setFitAll] = useState(false);
  const [zoomCount, setZoomCount] = useState(0);
  const [mapInstanceId, setMapInstanceId] = useState(0);

  const mappedSpots = useMemo(() => spots.filter((s) => s.hasCoords && s.coords !== null), [spots]);
  const grouped = useMemo(() => mainGroup(mappedSpots), [mappedSpots]);
  const selectedSpot = useMemo(() => mappedSpots.find((s) => s.id === selectedId) ?? null, [mappedSpots, selectedId]);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onPickRef = useRef(onPickCoords);
  onPickRef.current = onPickCoords;
  const pickModeRef = useRef(pickMode);
  pickModeRef.current = pickMode;
  const onCenterRef = useRef(onCenterChange);
  onCenterRef.current = onCenterChange;

  useEffect(() => {
    setHydrated(true);
    if (!staticOnly && !supportsWebGL()) {
      setFallback(true);
    }
  }, [staticOnly]);

  const fitToSpots = useCallback(
    (targets: PlaceSpot<T>[], opts: { instant?: boolean } = {}) => {
      const map = mapRef.current;
      const lib = runtimeRef.current;
      if (!map || !lib || targets.length === 0) return;
      const animate = !opts.instant && !prefersReducedMotion();
      if (targets.length === 1) {
        const c = targets[0]!.coords!;
        map.easeTo({ center: [c.lng, c.lat], zoom: 14, duration: animate ? 320 : 0 });
        return;
      }
      const bounds = new lib.LngLatBounds();
      for (const s of targets) {
        if (s.coords) bounds.extend([s.coords.lng, s.coords.lat]);
      }
      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 56, maxZoom: 15, duration: animate ? 320 : 0 });
      }
    },
    [],
  );

  // Render/update clustered pin markers on map move/zoom/spots/selection changes.
  const syncMarkers = useCallback(() => {
    const map = mapRef.current;
    const lib = runtimeRef.current;
    if (!map || !lib) return;

    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    if (mappedSpots.length === 0) return;

    const projected = mappedSpots.map((spot) => {
      const pt = map.project([spot.coords!.lng, spot.coords!.lat]);
      return { spot, x: pt.x, y: pt.y };
    });
    const clusters = clusterSpots(projected, 42, selectedId);

    for (const c of clusters) {
      const lngLat: [number, number] = c.kind === "spot" ? [c.spot.coords!.lng, c.spot.coords!.lat] : [c.lng, c.lat];
      const el = buildMarkerElement(
        c,
        selectedId,
        (id) => onSelectRef.current(id),
        (clusterMembers) => fitToSpots(clusterMembers),
      );
      const marker = new lib.Marker({ element: el, anchor: "center" }).setLngLat(lngLat).addTo(map);
      markersRef.current.push(marker);
    }
  }, [mappedSpots, selectedId, fitToSpots]);

  const syncMarkersRef = useRef(syncMarkers);
  syncMarkersRef.current = syncMarkers;

  // Boot MapLibre strictly on the client in interactive mode when WebGL is available.
  useEffect(() => {
    if (!hydrated || staticOnly || fallback) return;
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let observer: MutationObserver | null = null;
    let mql: MediaQueryList | null = null;
    let applyTheme: (() => void) | null = null;
    let mapInstance: MapLibreMap | null = null;
    let currentDark = detectDark(fixedDark);

    void (async () => {
      try {
        const mod = await import("./MapLibreRuntime");
        if (cancelled) return;
        runtimeRef.current = mod;

        const initial = grouped.main[0]?.coords ?? pickedCoords ?? { lat: 45.5202, lng: -122.6742 };
        const map = new mod.Map({
          container: el,
          style: currentDark ? STYLE_DARK : STYLE_LIGHT,
          center: [initial.lng, initial.lat],
          zoom: grouped.main.length <= 1 ? 13 : 11,
          attributionControl: false,
        });
        mapInstance = map;
        mapRef.current = map;

        const onViewport = () => {
          syncMarkersRef.current();
          const c = map.getCenter();
          onCenterRef.current?.({ lat: round6(c.lat), lng: round6(c.lng) });
        };

        map.on("style.load", () => {
          hidePoiLayers(map);
          syncMarkersRef.current();
        });
        map.on("resize", () => syncMarkersRef.current());
        map.on("moveend", onViewport);
        map.on("zoomend", () => {
          syncMarkersRef.current();
          setZoomCount((z) => z + 1);
        });
        map.on("click", (e: MapMouseEvent) => {
          if (pickModeRef.current) {
            onPickRef.current?.({ lat: round6(e.lngLat.lat), lng: round6(e.lngLat.lng) });
          } else {
            onSelectRef.current(null);
          }
        });
        map.getCanvas().addEventListener("webglcontextcreationerror", () => {
          if (!cancelled) setFallback(true);
        });
        map.on("error", () => {
          // Offline or blocked tile server: keep interactive pins without uncaught errors.
        });

        applyTheme = () => {
          const nextDark = detectDark(fixedDark);
          if (nextDark !== currentDark) {
            currentDark = nextDark;
            map.setStyle(nextDark ? STYLE_DARK : STYLE_LIGHT);
          }
        };

        if (typeof MutationObserver !== "undefined") {
          observer = new MutationObserver(applyTheme);
          observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        }
        if (window.matchMedia) {
          mql = window.matchMedia("(prefers-color-scheme: dark)");
          mql.addEventListener?.("change", applyTheme);
        }

        if (grouped.main.length > 0 && !initialFitDoneRef.current) {
          initialFitDoneRef.current = true;
          fitToSpots(fitAll ? mappedSpots : grouped.main, { instant: true });
        }
        syncMarkersRef.current();
        if (!cancelled) setMapInstanceId((n) => n + 1);
      } catch {
        if (!cancelled) setFallback(true);
      }
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (mql && applyTheme) mql.removeEventListener?.("change", applyTheme);
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      pickMarkerRef.current?.remove();
      pickMarkerRef.current = null;
      mapInstance?.remove();
      mapRef.current = null;
      initialFitDoneRef.current = false;
    };
    // Intentionally mounted once per live MapCanvas instance; spot updates run via syncMarkers & effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, staticOnly, fallback, fixedDark]);

  // Keep markers & initial camera synced when spots or selection change.
  useEffect(() => {
    if (!mapInstanceId || !mapRef.current || !runtimeRef.current) return;
    if (mappedSpots.length > 0 && !initialFitDoneRef.current) {
      initialFitDoneRef.current = true;
      fitToSpots(fitAll ? mappedSpots : grouped.main, { instant: true });
    }
    syncMarkers();
  }, [mapInstanceId, mappedSpots, grouped.main, fitAll, syncMarkers, fitToSpots, zoomCount]);

  // Center gently on newly selected pin only if it lies outside the inner 70% of the viewport.
  useEffect(() => {
    const map = mapRef.current;
    if (!mapInstanceId || !map || !selectedSpot?.coords) return;
    const { lat, lng } = selectedSpot.coords;
    const bounds = map.getBounds?.();
    if (bounds) {
      const spanLat = bounds.getNorth() - bounds.getSouth();
      const spanLng = bounds.getEast() - bounds.getWest();
      const padLat = spanLat * 0.15;
      const padLng = spanLng * 0.15;
      const inInnerFrame =
        lat >= bounds.getSouth() + padLat &&
        lat <= bounds.getNorth() - padLat &&
        lng >= bounds.getWest() + padLng &&
        lng <= bounds.getEast() - padLng;
      if (inInnerFrame) return;
    }
    const animate = !prefersReducedMotion();
    map.easeTo({
      center: [lng, lat],
      zoom: Math.max(map.getZoom(), 13.5),
      duration: animate ? 280 : 0,
    });
  }, [mapInstanceId, selectedSpot]);

  // User location marker.
  useEffect(() => {
    const map = mapRef.current;
    const lib = runtimeRef.current;
    userMarkerRef.current?.remove();
    userMarkerRef.current = null;
    if (!mapInstanceId || !map || !lib || !userLocation) return;

    const dot = document.createElement("div");
    dot.className = "map-user-dot";
    dot.setAttribute("aria-label", "Your location");
    userMarkerRef.current = new lib.Marker({ element: dot, anchor: "center" })
      .setLngLat([userLocation.lng, userLocation.lat])
      .addTo(map);
    return () => {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
    };
  }, [userLocation, mapInstanceId]);

  // Recenter when "My location" completes (or once MapLibre finishes booting after a click).
  useEffect(() => {
    const map = mapRef.current;
    if (!mapInstanceId || !map || !userLocation) return;
    if (userLocationSeq <= lastCenteredLocSeqRef.current) return;
    lastCenteredLocSeqRef.current = userLocationSeq;
    map.easeTo({
      center: [userLocation.lng, userLocation.lat],
      zoom: Math.max(map.getZoom(), 13),
      duration: prefersReducedMotion() ? 0 : 320,
    });
  }, [userLocation, userLocationSeq, mapInstanceId]);

  // Pick-mode pin marker.
  useEffect(() => {
    const map = mapRef.current;
    const lib = runtimeRef.current;
    pickMarkerRef.current?.remove();
    pickMarkerRef.current = null;
    if (!mapInstanceId || !map || !lib || !pickMode || !pickedCoords) return;

    const el = document.createElement("div");
    el.className = "map-pick-pin";
    el.setAttribute("aria-label", "Chosen map pin");
    pickMarkerRef.current = new lib.Marker({ element: el, anchor: "center" })
      .setLngLat([pickedCoords.lng, pickedCoords.lat])
      .addTo(map);
    return () => {
      pickMarkerRef.current?.remove();
      pickMarkerRef.current = null;
    };
  }, [pickMode, pickedCoords, mapInstanceId]);

  const showStaticSvg = staticOnly || !hydrated || fallback;

  return (
    <div className={`map-canvas-shell${pickMode ? " is-picking" : ""}`}>
      {showStaticSvg ? (
        <MapPreviewSvg
          spots={mappedSpots}
          selectedId={selectedId}
          interactive={!staticOnly}
          pickMode={pickMode}
          pickedCoords={pickedCoords}
          onSelect={(id) => onSelect(id)}
          onPickCoords={onPickCoords}
        />
      ) : (
        <div
          ref={containerRef}
          className="map-libre-container"
          role="region"
          aria-label="Places map"
        />
      )}

      {!staticOnly && (
        <>
          {pickMode && (
            <div className="map-pick-banner" role="status">
              Click anywhere on the map to set the pin.
            </div>
          )}

          {grouped.outliers.length > 0 && !fitAll && (
            <div className="map-outlier-pill">
              <span>{grouped.main.length} in main area · {grouped.outliers.length} far away</span>
              <button
                type="button"
                className="map-pill-btn"
                onClick={() => {
                  setFitAll(true);
                  fitToSpots(mappedSpots);
                }}
              >
                Show all
              </button>
            </div>
          )}

          <div className="map-controls" role="group" aria-label="Map controls">
            {onRequestLocation && (
              <button
                type="button"
                className={`map-ctrl-btn${userLocation ? " is-on" : ""}`}
                onClick={onRequestLocation}
                disabled={locationBusy}
                aria-label="Center near my location and sort nearest first"
                title="My location"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" fill="currentColor" />
                  <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            )}
            {!fallback && mappedSpots.length > 0 && (
              <>
                <button
                  type="button"
                  className="map-ctrl-btn"
                  aria-label="Zoom in"
                  title="Zoom in"
                  onClick={() => {
                    const m = mapRef.current;
                    if (m) m.zoomIn({ duration: prefersReducedMotion() ? 0 : 200 });
                  }}
                >
                  +
                </button>
                <button
                  type="button"
                  className="map-ctrl-btn"
                  aria-label="Zoom out"
                  title="Zoom out"
                  onClick={() => {
                    const m = mapRef.current;
                    if (m) m.zoomOut({ duration: prefersReducedMotion() ? 0 : 200 });
                  }}
                >
                  −
                </button>
                <button
                  type="button"
                  className="map-ctrl-btn"
                  aria-label="Fit all places on the map"
                  title="Fit all"
                  onClick={() => {
                    setFitAll(true);
                    fitToSpots(mappedSpots);
                  }}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {locationError && (
            <p className="map-loc-error" role="status">
              {locationError}
            </p>
          )}

          <p className="map-attribution">
            Map tiles by{" "}
            <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer" className="link">
              OpenFreeMap
            </a>{" "}
            &amp;{" "}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="link">
              OpenStreetMap
            </a>{" "}
            · sees only the map area on screen
          </p>
        </>
      )}
    </div>
  );
}

/**
 * Clean theme-tinted vector street canvas used in previews, thumbnails, SSR before hydration, and WebGL fallbacks.
 * Never makes external tile or network requests.
 */
function MapPreviewSvg<T extends PlaceItemLike>({
  spots,
  selectedId,
  interactive,
  pickMode,
  pickedCoords,
  onSelect,
  onPickCoords,
}: {
  spots: PlaceSpot<T>[];
  selectedId: string | null;
  interactive: boolean;
  pickMode: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onSelect: (id: string | null) => void;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
}) {
  const layout = useMemo(() => {
    const pts = spots.filter((s) => s.coords !== null);
    if (pts.length === 0) {
      return {
        bounds: { minLat: 45.51, maxLat: 45.53, minLng: -122.69, maxLng: -122.66 },
        pins: interactive
          ? []
          : [
              { id: "sample_a", x: 34, y: 42, done: false, kind: "drink" as PlaceKind, label: "Coffee" },
              { id: "sample_b", x: 58, y: 31, done: false, kind: "shop" as PlaceKind, label: "Books" },
              { id: "sample_c", x: 68, y: 63, done: true, kind: "eat" as PlaceKind, label: "Noodles" },
            ],
      };
    }

    const lats = pts.map((s) => s.coords!.lat);
    const lngs = pts.map((s) => s.coords!.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padLat = Math.max((maxLat - minLat) * 0.28, 0.008);
    const padLng = Math.max((maxLng - minLng) * 0.28, 0.01);
    const loLat = minLat - padLat;
    const hiLat = maxLat + padLat;
    const loLng = minLng - padLng;
    const hiLng = maxLng + padLng;

    return {
      bounds: { minLat: loLat, maxLat: hiLat, minLng: loLng, maxLng: hiLng },
      pins: pts.map((s) => ({
        id: s.id,
        x: 12 + ((s.coords!.lng - loLng) / (hiLng - loLng)) * 76,
        y: 16 + (1 - (s.coords!.lat - loLat) / (hiLat - loLat)) * 68,
        done: s.done,
        kind: s.kind,
        label: s.item.text,
      })),
    };
  }, [spots, interactive]);

  return (
    <div
      className="map-svg-fallback"
      role={interactive ? "region" : undefined}
      aria-label={interactive ? "Places map" : undefined}
      onClick={(e) => {
        if (!interactive) return;
        if (pickMode && onPickCoords) {
          const rect = e.currentTarget.getBoundingClientRect();
          const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          const lat = layout.bounds.maxLat - ry * (layout.bounds.maxLat - layout.bounds.minLat);
          const lng = layout.bounds.minLng + rx * (layout.bounds.maxLng - layout.bounds.minLng);
          onPickCoords({ lat: round6(lat), lng: round6(lng) });
          return;
        }
        onSelect(null);
      }}
    >
      <svg viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice" className="map-svg-bg" aria-hidden="true">
        <rect width="480" height="320" className="map-svg-land" />
        <path d="M0 245 Q130 220 250 255 T480 230 L480 320 L0 320 Z" className="map-svg-water" />
        <rect x="42" y="42" width="94" height="62" rx="14" className="map-svg-park" />
        <rect x="330" y="96" width="84" height="58" rx="16" className="map-svg-park" />
        <g className="map-svg-roads" fill="none" strokeLinecap="round">
          <path d="M-10 92 L490 64 M-10 156 L490 144 M-10 212 L490 198" strokeWidth="3" />
          <path d="M108 -10 L132 330 M236 -10 L218 330 M352 -10 L376 330" strokeWidth="3" />
          <path d="M40 32 L440 284 M310 14 L84 290" strokeWidth="1.75" opacity="0.6" />
        </g>
        {!interactive &&
          layout.pins.map((p) => (
            <g key={p.id} transform={`translate(${(p.x / 100) * 480} ${(p.y / 100) * 320})`}>
              <circle r="13" className={p.done ? "map-svg-pin-done" : "map-svg-pin"} />
              <circle r="4.5" className={p.done ? "map-svg-pin-done-dot" : "map-svg-pin-dot"} />
            </g>
          ))}
      </svg>

      {interactive &&
        layout.pins.map((p) => {
          const isSelected = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className="map-coin map-fallback-pin"
              aria-label={`${p.label}${p.done ? " (been there)" : ""}`}
              aria-pressed={isSelected}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(p.id);
              }}
            >
              <span
                className={`map-coin-disc${p.done ? " is-done" : ""}${isSelected ? " is-selected" : ""}`}
                aria-hidden="true"
              >
                <PlaceKindIcon kind={p.kind} />
              </span>
            </button>
          );
        })}

      {interactive && pickMode && pickedCoords && (
        <div
          className="map-pick-pin map-fallback-pin"
          style={{
            left: `${Math.max(8, Math.min(92, ((pickedCoords.lng - layout.bounds.minLng) / (layout.bounds.maxLng - layout.bounds.minLng)) * 100))}%`,
            top: `${Math.max(8, Math.min(92, (1 - (pickedCoords.lat - layout.bounds.minLat) / (layout.bounds.maxLat - layout.bounds.minLat)) * 100))}%`,
          }}
          aria-label="Chosen map pin"
        />
      )}
    </div>
  );
}
