import type { Route } from "./+types/place-search";
import { apiBaseUrl } from "~/lib/config.server";
import { photonFeaturesToResults, type PlaceSearchResult } from "~/lib/places";
import { getSessionToken } from "~/lib/session.server";

const MOCK_PLACES: PlaceSearchResult[] = [
  { id: "mock_ueno", name: "Ueno Park", address: "Uenokoen, Taito City, Tokyo, Japan", lat: 35.7141, lng: 139.7745, suggestedKind: "See" },
  { id: "mock_tsukiji", name: "Tsukiji Outer Market", address: "4 Chome-16-2 Tsukiji, Chuo City, Tokyo, Japan", lat: 35.6655, lng: 139.7707, suggestedKind: "Eat" },
  { id: "mock_mameya", name: "Koffee Mameya", address: "4-15-3 Jingumae, Shibuya, Tokyo, Japan", lat: 35.6659, lng: 139.7115, suggestedKind: "Drink" },
  { id: "mock_shibuya_loft", name: "Shibuya Loft", address: "21-1 Udagawacho, Shibuya, Tokyo, Japan", lat: 35.6612, lng: 139.7001, suggestedKind: "Shop" },
  { id: "mock_cedar", name: "Cedar & Steam Coffee", address: "418 NW Alder St, Portland, OR", lat: 45.5231, lng: -122.6765, suggestedKind: "Drink" },
  { id: "mock_harbor", name: "Harbor Street Books", address: "1105 NW Couch St, Portland, OR", lat: 45.5236, lng: -122.6819, suggestedKind: "Shop" },
  { id: "mock_lantern", name: "Lantern Noodle House", address: "2214 SE Hawthorne Blvd, Portland, OR", lat: 45.5122, lng: -122.6431, suggestedKind: "Eat" },
  { id: "mock_botanical", name: "Riverfront Botanical Walk", address: "900 SW Naito Pkwy, Portland, OR", lat: 45.5159, lng: -122.6746, suggestedKind: "See" },
  { id: "mock_parkview", name: "Parkview Hotel", address: "220 SW Park Ave, Portland, OR", lat: 45.5205, lng: -122.6791, suggestedKind: "Stay" },
];

const NO_STORE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

/**
 * Authenticated, same-origin proxy for place lookup via OpenStreetMap Photon (`SPEC 43.2`).
 * Sends ONLY the user's explicit search query and an optional coarse map center to Photon —
 * never cookies, list IDs, user identity, or other list items.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const token = getSessionToken(request);
  if (!token) {
    return Response.json({ error: "Sign in to search places.", results: [] }, { status: 401, headers: NO_STORE });
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 2) {
    return Response.json({ results: [] }, { headers: NO_STORE });
  }

  if (apiBaseUrl() === "mock") {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = MOCK_PLACES.filter((p) => {
      const hay = `${p.name} ${p.address ?? ""} ${p.suggestedKind ?? ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
    return Response.json({ results: matches.slice(0, 6) }, { headers: NO_STORE });
  }

  const photonUrl = new URL("https://photon.komoot.io/api/");
  photonUrl.searchParams.set("q", q);
  photonUrl.searchParams.set("limit", "6");
  photonUrl.searchParams.set("lang", "en");

  const latParam = url.searchParams.get("lat");
  const lonParam = url.searchParams.get("lon");
  if (latParam !== null && lonParam !== null) {
    const lat = Number(latParam);
    const lon = Number(lonParam);
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      // Coarse ~1 km bias from current viewport center; never send exact coordinates.
      photonUrl.searchParams.set("lat", lat.toFixed(2));
      photonUrl.searchParams.set("lon", lon.toFixed(2));
    }
  }

  try {
    const res = await fetch(photonUrl.toString(), {
      headers: {
        "User-Agent": "ShareList/1.0 (+https://sharelist.app)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return Response.json(
        {
          results: [],
          error: "Place search is unavailable right now. You can enter an address or drop a pin on the map.",
        },
        { status: 502, headers: NO_STORE },
      );
    }
    const geojson = await res.json();
    const results = photonFeaturesToResults(geojson);
    return Response.json({ results }, { headers: NO_STORE });
  } catch {
    return Response.json(
      {
        results: [],
        error: "Place search timed out. You can enter an address or drop a pin on the map.",
      },
      { status: 504, headers: NO_STORE },
    );
  }
}
