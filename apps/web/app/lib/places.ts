/**
 * Pure helpers for the Map layout (`layout: "map"`): place coordinates validation, category icons,
 * human-uploaded cover photo resolution (SPEC 53), outlier filtering, screen-space clustering,
 * Photon geocoder normalization, and distance formatting.
 *
 * Kept DOM- and MapLibre-free so it runs in `node --test`, Workers SSR, and browser bundles alike.
 */
import type { Entry, Item, Place } from "./types.ts";

/** Maximum place name and address lengths enforced by the server API (`SPEC 43`). */
export const PLACE_NAME_MAX = 120;
export const PLACE_ADDRESS_MAX = 300;

export type PlaceKind = "eat" | "drink" | "see" | "shop" | "stay" | "pin";
export type SuggestedKindLabel = "Eat" | "Drink" | "See" | "Shop" | "Stay";

export interface PlaceCoverPhoto {
  id: string;
  url: string;
  alt: string;
}

export interface PlaceItemLike extends Pick<Item, "id" | "text" | "status" | "fields" | "place" | "archived_at" | "pending_review"> {
  entries?: Entry[];
}

export interface PlaceSpot<T extends PlaceItemLike = PlaceItemLike> {
  id: string;
  item: T;
  done: boolean;
  place: Place | null;
  hasCoords: boolean;
  coords: { lat: number; lng: number } | null;
  kind: PlaceKind;
  kindLabel: string | null;
  secondary: string | null;
  coverPhoto: PlaceCoverPhoto | null;
  photos: PlaceCoverPhoto[];
}

export type PlaceCluster<T extends PlaceItemLike = PlaceItemLike> =
  | { kind: "spot"; spot: PlaceSpot<T> }
  | { kind: "cluster"; id: string; spots: PlaceSpot<T>[]; lat: number; lng: number };

export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  suggestedKind: SuggestedKindLabel | null;
}

export function round6(n: number): number {
  return Math.round(n * 1_000_000) / 1_000_000;
}

export function validCoords(lat: unknown, lng: unknown): { lat: number; lng: number } | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat: round6(lat), lng: round6(lng) };
}

export function parsePlaceCoords(latRaw: string, lngRaw: string): { coords: { lat: number; lng: number } | null; error?: string } {
  const latStr = latRaw.trim();
  const lngStr = lngRaw.trim();
  if (!latStr && !lngStr) return { coords: null };
  if (!latStr || !lngStr) return { coords: null, error: "Give both latitude and longitude." };
  const lat = Number(latStr);
  const lng = Number(lngStr);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) return { coords: null, error: "Latitude must be between -90 and 90." };
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) return { coords: null, error: "Longitude must be between -180 and 180." };
  return { coords: { lat: round6(lat), lng: round6(lng) } };
}

const KIND_MATCHERS: Array<[PlaceKind, RegExp]> = [
  ["eat", /\b(eat|food|restaurant|cafe|bakery|diner|ramen|noodle|lunch|dinner|brunch)\b/i],
  ["drink", /\b(drink|coffee|tea|bar|pub|cocktail|wine|brewery|taproom)\b/i],
  ["see", /\b(see|park|museum|gallery|landmark|view|walk|trail|garden|hike|beach)\b/i],
  ["shop", /\b(shop|store|market|bookshop|books|boutique|grocery|bakery)\b/i],
  ["stay", /\b(stay|hotel|inn|hostel|lodge|resort|cabin|camp)\b/i],
];

export function placeKindOf(item: Pick<Item, "fields">): { kind: PlaceKind; kindLabel: string | null } {
  const raw = item.fields?.kind;
  const label = typeof raw === "string" && raw.trim() ? raw.trim() : null;
  if (!label) return { kind: "pin", kindLabel: null };
  for (const [kind, re] of KIND_MATCHERS) {
    if (re.test(label)) return { kind, kindLabel: label };
  }
  return { kind: "pin", kindLabel: label };
}

/**
 * SPEC 53: Only photos uploaded by humans (`author.kind === "user"`) on listed entries ever surface
 * on map pins or cards; current viewer's uploads come first. Never promote agent or suggested media.
 */
export function photosForItem(
  item: Pick<PlaceItemLike, "id" | "text" | "entries">,
  listId: string,
  viewerHandle?: string | null,
): PlaceCoverPhoto[] {
  const entries = (item.entries ?? []).filter((e) => e.status === "listed" && e.author.kind === "user");
  const sorted = viewerHandle
    ? [...entries].sort((a, b) => {
        const aMine = a.author.kind === "user" && a.author.handle === viewerHandle ? 0 : 1;
        const bMine = b.author.kind === "user" && b.author.handle === viewerHandle ? 0 : 1;
        return aMine - bMine;
      })
    : entries;
  const seen = new Set<string>();
  const out: PlaceCoverPhoto[] = [];
  for (const entry of sorted) {
    for (const file of entry.attachments ?? []) {
      if (!file.content_type.toLowerCase().startsWith("image/")) continue;
      if (seen.has(file.id)) continue;
      seen.add(file.id);
      out.push({
        id: file.id,
        url: `/l/${encodeURIComponent(listId)}/files/${encodeURIComponent(file.id)}`,
        alt: file.filename ? `${item.text} (${file.filename})` : item.text,
      });
    }
  }
  return out;
}

export function coverPhotoForItem(
  item: Pick<PlaceItemLike, "id" | "text" | "entries">,
  listId: string,
  viewerHandle?: string | null,
): PlaceCoverPhoto | null {
  return photosForItem(item, listId, viewerHandle)[0] ?? null;
}

function secondaryLine(itemText: string, place: Place | null): string | null {
  if (!place) return null;
  const titleNorm = itemText.trim().toLowerCase();
  const placeName = place.name?.trim() || null;
  const address = place.address?.trim() || null;
  if (address) return address;
  if (placeName && placeName.toLowerCase() !== titleNorm) return placeName;
  if (place.lat != null && place.lng != null) return `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`;
  return null;
}

export function toPlaceSpots<T extends PlaceItemLike>(
  items: T[],
  opts: { listId: string; isDone: (item: T) => boolean; viewerHandle?: string | null },
): {
  mappedOpen: PlaceSpot<T>[];
  unmappedOpen: PlaceSpot<T>[];
  beenThere: PlaceSpot<T>[];
  mappedAll: PlaceSpot<T>[];
  allSpots: PlaceSpot<T>[];
} {
  const mappedOpen: PlaceSpot<T>[] = [];
  const unmappedOpen: PlaceSpot<T>[] = [];
  const beenThere: PlaceSpot<T>[] = [];
  const allSpots: PlaceSpot<T>[] = [];

  for (const item of items) {
    if (item.pending_review) continue;
    const place = item.place ?? null;
    const coords = place ? validCoords(place.lat, place.lng) : null;
    const done = opts.isDone(item);
    const { kind, kindLabel } = placeKindOf(item);
    const photos = photosForItem(item, opts.listId, opts.viewerHandle);
    const spot: PlaceSpot<T> = {
      id: item.id,
      item,
      done,
      place,
      hasCoords: coords !== null,
      coords,
      kind,
      kindLabel,
      secondary: secondaryLine(item.text, place),
      coverPhoto: photos[0] ?? null,
      photos,
    };
    allSpots.push(spot);
    if (done) beenThere.push(spot);
    else if (spot.hasCoords) mappedOpen.push(spot);
    else unmappedOpen.push(spot);
  }

  return {
    mappedOpen,
    unmappedOpen,
    beenThere,
    mappedAll: allSpots.filter((s) => s.hasCoords),
    allSpots,
  };
}

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters: number, unit: "metric" | "imperial" = "metric"): string {
  if (!Number.isFinite(meters) || meters < 0) return "";
  if (unit === "imperial") {
    const miles = meters / 1609.344;
    if (miles < 0.2) return `${Math.max(10, Math.round((meters * 3.28084) / 50) * 50)} ft`;
    return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
  }
  if (meters < 950) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid]!;
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Matches iOS `mainGroup(points)`: excludes a small minority of far-away outlier pins so a single
 * cross-country place does not flatten a neighborhood map. "Fit all" brings every pin into view.
 */
export function mainGroup<T extends PlaceItemLike>(spots: PlaceSpot<T>[]): {
  main: PlaceSpot<T>[];
  outliers: PlaceSpot<T>[];
} {
  const mapped = spots.filter((s) => s.coords !== null);
  if (mapped.length < 4) return { main: mapped, outliers: [] };

  const center = {
    lat: median(mapped.map((s) => s.coords!.lat).sort((a, b) => a - b)),
    lng: median(mapped.map((s) => s.coords!.lng).sort((a, b) => a - b)),
  };
  const withDist = mapped.map((spot) => ({ spot, dist: haversineMeters(center, spot.coords!) }));
  const medDist = median(withDist.map((d) => d.dist).sort((a, b) => a - b));
  const cutoff = Math.max(medDist * 3, 2500);

  const main: PlaceSpot<T>[] = [];
  const outliers: PlaceSpot<T>[] = [];
  for (const entry of withDist) {
    if (entry.dist <= cutoff) main.push(entry.spot);
    else outliers.push(entry.spot);
  }
  if (outliers.length === 0 || outliers.length * 3 > mapped.length) {
    return { main: mapped, outliers: [] };
  }
  return { main, outliers };
}

/**
 * Greedy screen-space clustering for map pins. Never folds `selectedId` into a cluster so the
 * focused pin stays visible and liftable at any zoom level.
 */
export function clusterSpots<T extends PlaceItemLike>(
  projected: Array<{ spot: PlaceSpot<T>; x: number; y: number }>,
  thresholdPx = 42,
  selectedId?: string | null,
): PlaceCluster<T>[] {
  const out: PlaceCluster<T>[] = [];
  const groups: Array<{ anchorX: number; anchorY: number; spots: PlaceSpot<T>[] }> = [];

  for (const entry of projected) {
    if (!entry.spot.coords) continue;
    if (entry.spot.id === selectedId) {
      out.push({ kind: "spot", spot: entry.spot });
      continue;
    }
    const target = groups.find((g) => Math.hypot(g.anchorX - entry.x, g.anchorY - entry.y) <= thresholdPx);
    if (target) {
      target.spots.push(entry.spot);
    } else {
      groups.push({ anchorX: entry.x, anchorY: entry.y, spots: [entry.spot] });
    }
  }

  for (const g of groups) {
    if (g.spots.length === 1) {
      out.push({ kind: "spot", spot: g.spots[0]! });
    } else {
      const n = g.spots.length;
      const lat = g.spots.reduce((sum, s) => sum + s.coords!.lat, 0) / n;
      const lng = g.spots.reduce((sum, s) => sum + s.coords!.lng, 0) / n;
      out.push({
        kind: "cluster",
        id: g.spots.map((s) => s.id).sort().join("|"),
        spots: g.spots,
        lat,
        lng,
      });
    }
  }
  return out;
}

const OSM_KIND_MAP: Array<[RegExp, SuggestedKindLabel]> = [
  [/^(amenity:(restaurant|fast_food|bakery|ice_cream|food_court))$/i, "Eat"],
  [/^(amenity:(cafe|bar|pub|biergarten|tea))$/i, "Drink"],
  [/^(shop:(bakery|butcher|cheese|pastry|coffee))$/i, "Eat"],
  [/^(shop:(beverages|tea|wine))$/i, "Drink"],
  [/^(tourism:(museum|attraction|gallery|viewpoint|zoo|aquarium|theme_park)|leisure:(park|garden|nature_reserve)|historic:.+)$/i, "See"],
  [/^(shop:.+|amenity:marketplace)$/i, "Shop"],
  [/^(tourism:(hotel|hostel|motel|guest_house|resort|chalet))$/i, "Stay"],
];

export function suggestKindFromOsm(osmKey?: string | null, osmValue?: string | null): SuggestedKindLabel | null {
  if (!osmKey || !osmValue) return null;
  const pair = `${osmKey}:${osmValue}`;
  for (const [re, label] of OSM_KIND_MAP) {
    if (re.test(pair)) return label;
  }
  return null;
}

interface PhotonProps {
  osm_type?: unknown;
  osm_id?: unknown;
  osm_key?: unknown;
  osm_value?: unknown;
  name?: unknown;
  housenumber?: unknown;
  street?: unknown;
  district?: unknown;
  locality?: unknown;
  city?: unknown;
  county?: unknown;
  state?: unknown;
  country?: unknown;
}

const asStr = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** Normalizes Komoot Photon GeoJSON into ShareList `PlaceSearchResult` items. */
export function photonFeaturesToResults(geojson: unknown): PlaceSearchResult[] {
  if (!geojson || typeof geojson !== "object") return [];
  const features = (geojson as { features?: unknown }).features;
  if (!Array.isArray(features)) return [];

  const results: PlaceSearchResult[] = [];
  const seen = new Set<string>();

  for (let idx = 0; idx < features.length; idx++) {
    const f = features[idx] as { geometry?: { coordinates?: unknown }; properties?: PhotonProps } | null;
    const rawCoords = f?.geometry?.coordinates;
    if (!Array.isArray(rawCoords) || rawCoords.length < 2) continue;
    const lng = Number(rawCoords[0]);
    const lat = Number(rawCoords[1]);
    const coords = validCoords(lat, lng);
    if (!coords) continue;

    const p = f?.properties ?? {};
    const street = [asStr(p.housenumber), asStr(p.street)].filter(Boolean).join(" ");
    const cityPart = asStr(p.city) || asStr(p.locality) || asStr(p.district) || asStr(p.county);
    const state = asStr(p.state);
    const country = asStr(p.country);
    const rawName = asStr(p.name) || street || cityPart;
    if (!rawName) continue;

    const addressParts = [street, cityPart, state, country].filter((part, i, arr) => {
      if (!part) return false;
      if (i === 0 && part.toLowerCase() === rawName.toLowerCase()) return false;
      return arr.findIndex((x) => x.toLowerCase() === part.toLowerCase()) === i;
    });
    const address = addressParts.length > 0 ? addressParts.join(", ").slice(0, PLACE_ADDRESS_MAX).trim() || null : null;
    const clampedName = rawName.slice(0, PLACE_NAME_MAX).trim();
    if (!clampedName) continue;

    const dedupeKey = `${clampedName.toLowerCase()}|${coords.lat.toFixed(4)}|${coords.lng.toFixed(4)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const osmId = `${asStr(p.osm_type)}${typeof p.osm_id === "number" || typeof p.osm_id === "string" ? String(p.osm_id) : String(idx)}`;
    results.push({
      id: osmId || `ph_${idx}`,
      name: clampedName,
      address,
      lat: coords.lat,
      lng: coords.lng,
      suggestedKind: suggestKindFromOsm(asStr(p.osm_key), asStr(p.osm_value)),
    });
  }

  return results;
}

export function directionsUrl(place: Place | null | undefined): string | null {
  if (!place) return null;
  const coords = validCoords(place.lat, place.lng);
  if (coords) return `https://www.openstreetmap.org/directions?to=${coords.lat},${coords.lng}`;
  if (place.address?.trim()) return `https://www.openstreetmap.org/search?query=${encodeURIComponent(place.address.trim())}`;
  return null;
}
