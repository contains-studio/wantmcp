import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_ICON, HANDSHAKES, iconFor, isAppIcon } from "./app-icon.ts";

test("the browser offers four transparent handshakes and matching touch icons", () => {
  const svg = new Set<string>();
  for (const [name] of HANDSHAKES) {
    assert.ok(isAppIcon(name));
    assert.equal(iconFor(name), name);
    const file = (ext: string) => new URL(`../../public/icons/${name}.${ext}`, import.meta.url);
    const text = readFileSync(file("svg"), "utf8");
    assert.doesNotMatch(text, /<rect\b[^>]*fill=/);
    svg.add(text);
    const png = readFileSync(file("png"));
    assert.equal(png.readUInt32BE(16), 180);
    assert.equal(png.readUInt32BE(20), 180);
    assert.equal(png[25], 6, "RGBA touch icon");
  }
  assert.equal(svg.size, 4);
  const fallback = readFileSync(new URL("../../public/favicon.svg", import.meta.url), "utf8");
  assert.equal(fallback, readFileSync(new URL(`../../public/icons/${DEFAULT_ICON}.svg`, import.meta.url), "utf8"));
});

test("existing cookies keep their handshake, but new choices are just the pairing", () => {
  for (const [name] of HANDSHAKES) {
    for (const color of ["aqua", "cream", "mint", "butter"]) {
      assert.equal(iconFor(`${name}-${color}`), name);
      assert.equal(isAppIcon(`${name}-${color}`), false);
    }
  }
});

test("shares use the default handshake without the Aqua tile", () => {
  const asset = (name: string) => readFileSync(new URL(`../../../../assets/${name}.svg`, import.meta.url), "utf8");
  const icon = asset("icon");
  const mark = asset("handshake");
  assert.ok(!mark.includes("#85ced1"));
  assert.equal(mark, icon.replace('<rect width="128" height="128" fill="#85ced1"/>', ""));
});

test("unknown icon cookies never become paths", () => {
  for (const value of [null, "", "../people-aqua", "agents-aqua/foo", "people-unknown", "agents-mint-cream", "people-aqua.svg", "people-aqua\n", "constructor", 2]) {
    assert.equal(isAppIcon(value), false);
    assert.equal(iconFor(value), DEFAULT_ICON);
  }
});
