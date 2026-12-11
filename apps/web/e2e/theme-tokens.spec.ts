import { expect, test } from "@playwright/test";

test("GET /themes.json returns the theme catalogue index with CORS and cache headers", async ({ request }) => {
  const res = await request.get("/themes.json");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/json");
  expect(res.headers()["access-control-allow-origin"]).toBe("*");
  expect(res.headers()["cache-control"]).toContain("public");

  const body = await res.json();
  expect(body.version).toBe(1);
  expect(body.templates).toHaveLength(12);
  expect(body.occasions).toHaveLength(9);
  expect(body.presets).toHaveLength(12);
  expect(body.account_palettes).toHaveLength(8);
  expect(body.custom_seed.pattern).toBe("c-<rrggbb>-<n|s|r>[-<card><font>]");
});

test("GET /themes/:slug.json resolves presets, custom seeds, account palettes, and out-of-season occasions", async ({ request }) => {
  const ocean = await request.get("/themes/sheet--ocean.json");
  expect(ocean.status()).toBe(200);
  expect(ocean.headers()["content-type"]).toContain("application/json");
  expect(ocean.headers()["access-control-allow-origin"]).toBe("*");
  const oceanJson = await ocean.json();
  expect(oceanJson.slug).toBe("sheet--ocean");
  expect(oceanJson.layout).toBe("sheet");
  expect(oceanJson.colors.background).toMatch(/^#[0-9a-f]{6}$/i);
  expect(oceanJson.palettes.light.accent).toMatch(/^#[0-9a-f]{6}$/i);
  expect(oceanJson.palettes.dark.accent).toMatch(/^#[0-9a-f]{6}$/i);
  expect(oceanJson.cover_image_url).toBeNull();

  const custom = await request.get("/themes/sheet--c-12a594-s.json");
  expect(custom.status()).toBe(200);
  const customJson = await custom.json();
  expect(customJson.slug).toBe("sheet--c-12a594-s");
  expect(customJson.group).toBe("custom");
  expect(customJson.fonts.display).toBeTruthy();
  expect(customJson.shape.card_radius).toBe("18px");

  const inherited = await request.get("/themes/sheet.json?format=shopping&palette=firefly&mode=dark");
  expect(inherited.status()).toBe(200);
  const inheritedJson = await inherited.json();
  expect(inheritedJson.account_palette).toBe("firefly");
  expect(inheritedJson.mode).toBe("dark");
  expect(inheritedJson.colors.background).toBe("#112920");

  // Out-of-season occasions resolve directly to JSON instead of redirecting like HTML previews.
  const halloween = await request.get("/themes/board--halloween.json?format=tasks", { maxRedirects: 0 });
  expect(halloween.status()).toBe(200);
  const halloweenJson = await halloween.json();
  expect(halloweenJson.slug).toBe("board--halloween");
  expect(halloweenJson.fixed_scheme).toBe("dark");

  const cal = await request.get("/themes/calendar--ocean.json?format=tasks");
  expect(cal.status()).toBe(200);
  const calJson = await cal.json();
  expect(calJson.slug).toBe("calendar--ocean");
  expect(calJson.layout).toBe("calendar");

  const mapRes = await request.get("/themes/map--ocean.json?format=tasks");
  expect(mapRes.status()).toBe(200);
  const mapJson = await mapRes.json();
  expect(mapJson.slug).toBe("map--ocean");
  expect(mapJson.layout).toBe("map");
});

test("GET /themes/:slug.json validates slugs and query parameters cleanly", async ({ request }) => {
  const notFound = await request.get("/themes/nonexistent.json");
  expect(notFound.status()).toBe(404);
  expect(notFound.headers()["cache-control"]).toContain("no-store");

  const badMode = await request.get("/themes/sheet.json?mode=nope");
  expect(badMode.status()).toBe(400);
  expect(badMode.headers()["cache-control"]).toContain("no-store");
});
