import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Entry } from "./types.ts";
import {
  PLACE_ADDRESS_MAX,
  PLACE_NAME_MAX,
  clusterSpots,
  coverPhotoForItem,
  directionsUrl,
  formatDistance,
  haversineMeters,
  mainGroup,
  parsePlaceCoords,
  photonFeaturesToResults,
  photosForItem,
  placeKindOf,
  toPlaceSpots,
  type PlaceItemLike,
} from "./places.ts";

function makeEntry(overrides: Partial<Entry> = {}): Entry {
  return {
    id: overrides.id ?? "ent_1",
    item_id: overrides.item_id ?? "itm_1",
    list_id: overrides.list_id ?? "lst_1",
    url: overrides.url ?? "https://sharelist.app/l/lst_1#ent_1",
    status: overrides.status ?? "listed",
    kind: overrides.kind ?? "update",
    author: overrides.author ?? { kind: "user", handle: "alice" },
    title: overrides.title ?? "Photo note",
    description: overrides.description ?? "",
    product_url: overrides.product_url ?? null,
    links: overrides.links ?? [],
    buy_url: overrides.buy_url ?? null,
    image_url: overrides.image_url ?? null,
    retailer: overrides.retailer ?? "",
    coupon_code: overrides.coupon_code ?? null,
    deal_starts_at: overrides.deal_starts_at ?? null,
    deal_ends_at: overrides.deal_ends_at ?? null,
    current_price: overrides.current_price ?? null,
    price_count: overrides.price_count ?? 0,
    created_at: overrides.created_at ?? "2026-12-01T10:00:00Z",
    updated_at: overrides.updated_at ?? "2026-12-01T10:00:00Z",
    promoted_by: overrides.promoted_by ?? null,
    promoted_at: overrides.promoted_at ?? null,
    comment_count: overrides.comment_count ?? 0,
    ...(overrides.attachments !== undefined ? { attachments: overrides.attachments } : {}),
  };
}

function makeItem(overrides: Partial<PlaceItemLike> = {}): PlaceItemLike {
  return {
    id: "itm_1",
    text: "Cedar & Steam Coffee",
    status: "open",
    place: { name: "Cedar & Steam Coffee", address: "418 NW Alder St, Portland, OR", lat: 45.5231, lng: -122.6765 },
    ...overrides,
  };
}

describe("parsePlaceCoords", () => {
  test("accepts empty coordinates, rejects unpaired or out-of-range coordinates, rounds to 6 decimals", () => {
    assert.deepEqual(parsePlaceCoords("", ""), { coords: null });
    assert.equal(parsePlaceCoords("45.5", "").error, "Give both latitude and longitude.");
    assert.equal(parsePlaceCoords("91", "-122").error, "Latitude must be between -90 and 90.");
    assert.equal(parsePlaceCoords("45", "181").error, "Longitude must be between -180 and 180.");
    assert.deepEqual(parsePlaceCoords("45.12345678", "-122.98765432"), {
      coords: { lat: 45.123457, lng: -122.987654 },
    });
  });
});

describe("placeKindOf & coverPhotoForItem (SPEC 53)", () => {
  test("maps fields.kind into icon categories", () => {
    assert.equal(placeKindOf({ fields: { kind: "Eat" } }).kind, "eat");
    assert.equal(placeKindOf({ fields: { kind: "Coffee Bar" } }).kind, "drink");
    assert.equal(placeKindOf({ fields: { kind: "Park" } }).kind, "see");
    assert.equal(placeKindOf({ fields: { kind: "Bookshop" } }).kind, "shop");
    assert.equal(placeKindOf({ fields: { kind: "Hotel" } }).kind, "stay");
    assert.equal(placeKindOf({}).kind, "pin");
  });

  test("ignores agent and suggested attachments, prioritizes current viewer uploads", () => {
    const item = makeItem({
      entries: [
        makeEntry({
          id: "ent_agent",
          author: { kind: "agent", agent_id: "agt_1", name: "Claude", owner_handle: "alice" },
          attachments: [{ id: "att_agent", filename: "agent.jpg", content_type: "image/jpeg", size_bytes: 100, url: "/x", created_at: "2026-12-01T10:00:00Z" }],
        }),
        makeEntry({
          id: "ent_suggested",
          status: "suggested",
          author: { kind: "user", handle: "bob" },
          attachments: [{ id: "att_sug", filename: "sug.jpg", content_type: "image/jpeg", size_bytes: 100, url: "/x", created_at: "2026-12-01T10:00:00Z" }],
        }),
        makeEntry({
          id: "ent_other",
          author: { kind: "user", handle: "bob" },
          attachments: [
            { id: "att_pdf", filename: "menu.pdf", content_type: "application/pdf", size_bytes: 200, url: "/x", created_at: "2026-12-01T10:00:00Z" },
            { id: "att_bob", filename: "latte.png", content_type: "image/png", size_bytes: 300, url: "/x", created_at: "2026-12-01T10:00:00Z" },
          ],
        }),
        makeEntry({
          id: "ent_alice",
          author: { kind: "user", handle: "alice" },
          attachments: [{ id: "att_alice", filename: "storefront.webp", content_type: "image/webp", size_bytes: 400, url: "/x", created_at: "2026-12-01T10:00:00Z" }],
        }),
      ],
    });

    const photos = photosForItem(item, "lst_places", "alice");
    assert.deepEqual(
      photos.map((p) => p.id),
      ["att_alice", "att_bob"],
    );
    assert.equal(coverPhotoForItem(item, "lst_places", "alice")?.url, "/l/lst_places/files/att_alice");
    assert.equal(coverPhotoForItem(item, "lst_places", "charlie")?.id, "att_bob");
  });
});

describe("mainGroup outlier filter & clusterSpots", () => {
  test("splits isolated far-away outliers when >= 4 points and <= 1/3 are outliers", () => {
    const items = [
      makeItem({ id: "a", place: { name: "A", address: null, lat: 45.5231, lng: -122.6765 } }),
      makeItem({ id: "b", place: { name: "B", address: null, lat: 45.5236, lng: -122.6819 } }),
      makeItem({ id: "c", place: { name: "C", address: null, lat: 45.5159, lng: -122.6746 } }),
      makeItem({ id: "d", place: { name: "D", address: null, lat: 45.5122, lng: -122.6431 } }),
      makeItem({ id: "tokyo", place: { name: "Tokyo", address: null, lat: 35.6762, lng: 139.6503 } }),
    ];
    const { mappedOpen } = toPlaceSpots(items, { listId: "lst_1", isDone: (i) => i.status === "done" });
    const { main, outliers } = mainGroup(mappedOpen);
    assert.deepEqual(
      outliers.map((s) => s.id),
      ["tokyo"],
    );
    assert.equal(main.length, 4);
  });

  test("never folds selected pin into a cluster", () => {
    const { mappedOpen } = toPlaceSpots(
      [
        makeItem({ id: "p1", place: { name: "P1", address: null, lat: 45.52, lng: -122.67 } }),
        makeItem({ id: "p2", place: { name: "P2", address: null, lat: 45.5205, lng: -122.6705 } }),
        makeItem({ id: "p3", place: { name: "P3", address: null, lat: 45.5208, lng: -122.6708 } }),
      ],
      { listId: "lst_1", isDone: () => false },
    );
    const clusters = clusterSpots(
      [
        { spot: mappedOpen[0]!, x: 100, y: 100 },
        { spot: mappedOpen[1]!, x: 112, y: 108 },
        { spot: mappedOpen[2]!, x: 118, y: 110 },
      ],
      42,
      "p1",
    );
    const soloSelected = clusters.find((c) => c.kind === "spot" && c.spot.id === "p1");
    const cluster = clusters.find((c) => c.kind === "cluster");
    assert.ok(soloSelected, "selected spot stays solo");
    assert.equal(cluster?.kind === "cluster" ? cluster.spots.length : 0, 2);
  });
});

describe("photonFeaturesToResults & distance helpers", () => {
  test("normalizes Photon GeoJSON and deduplicates duplicate coordinates", () => {
    const geojson = {
      type: "FeatureCollection",
      features: [
        {
          geometry: { type: "Point", coordinates: [139.7745, 35.7141] },
          properties: { osm_type: "R", osm_id: 123, osm_key: "leisure", osm_value: "park", name: "Ueno Park", city: "Tokyo", country: "Japan" },
        },
        {
          geometry: { type: "Point", coordinates: [139.7745, 35.7141] },
          properties: { osm_type: "N", osm_id: 456, osm_key: "leisure", osm_value: "park", name: "Ueno Park", city: "Tokyo", country: "Japan" },
        },
        {
          geometry: { type: "Point", coordinates: [-122.6765, 45.5231] },
          properties: { osm_type: "N", osm_id: 789, osm_key: "amenity", osm_value: "cafe", name: "Cedar Cafe", housenumber: "418", street: "NW Alder St", city: "Portland", state: "Oregon", country: "United States" },
        },
      ],
    };
    const results = photonFeaturesToResults(geojson);
    assert.equal(results.length, 2);
    assert.deepEqual(results[0], {
      id: "R123",
      name: "Ueno Park",
      address: "Tokyo, Japan",
      lat: 35.7141,
      lng: 139.7745,
      suggestedKind: "See",
    });
    assert.equal(results[1]?.suggestedKind, "Drink");
    assert.equal(results[1]?.address, "418 NW Alder St, Portland, Oregon, United States");
  });

  test("clamps overlong Photon place names and addresses to API limits", () => {
    const longName = "N".repeat(PLACE_NAME_MAX + 50);
    const longStreet = "S".repeat(PLACE_ADDRESS_MAX + 50);
    const results = photonFeaturesToResults({
      type: "FeatureCollection",
      features: [
        {
          geometry: { type: "Point", coordinates: [-122.67, 45.52] },
          properties: { osm_type: "N", osm_id: 1, name: longName, street: longStreet, city: "Portland" },
        },
      ],
    });
    assert.equal(PLACE_NAME_MAX, 120);
    assert.equal(PLACE_ADDRESS_MAX, 300);
    assert.equal(results[0]?.name.length, PLACE_NAME_MAX);
    assert.equal(results[0]?.address?.length, PLACE_ADDRESS_MAX);
  });

  test("calculates haversine distance, formats distances, and creates directions URL", () => {
    const m = haversineMeters({ lat: 45.5231, lng: -122.6765 }, { lat: 45.5236, lng: -122.6819 });
    assert.ok(m > 350 && m < 550);
    assert.equal(formatDistance(420), "420 m");
    assert.equal(formatDistance(2450), "2.5 km");
    assert.equal(directionsUrl({ name: "X", address: "Y", lat: 45.5, lng: -122.6 }), "https://www.openstreetmap.org/directions?to=45.5,-122.6");
    assert.equal(directionsUrl({ name: "X", address: "418 NW Alder St", lat: null, lng: null }), "https://www.openstreetmap.org/search?query=418%20NW%20Alder%20St");
  });
});
