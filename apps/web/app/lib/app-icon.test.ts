import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_ICON, HANDSHAKES, ICON_BACKGROUNDS, iconFor, isAppIcon } from "./app-icon.ts";

test("the icon menu has sixteen distinct drawings and opaque square touch icons", () => {
  const svg = new Set<string>();
  for (const [pair] of HANDSHAKES) {
    for (const [color, , fill] of ICON_BACKGROUNDS) {
      const name = `${pair}-${color}`;
      assert.ok(isAppIcon(name));
      assert.equal(iconFor(name), name);
      const file = (ext: string) => new URL(`../../public/icons/${name}.${ext}`, import.meta.url);
      const text = readFileSync(file("svg"), "utf8");
      assert.ok(text.includes(fill));
      svg.add(text);
      const png = readFileSync(file("png"));
      assert.equal(png.readUInt32BE(16), 180);
      assert.equal(png.readUInt32BE(20), 180);
      assert.ok([2, 6].includes(png[25]));
    }
  }
  assert.equal(svg.size, 16);
  const fallback = readFileSync(new URL("../../public/favicon.svg", import.meta.url), "utf8");
  assert.equal(fallback, readFileSync(new URL(`../../public/icons/${DEFAULT_ICON}.svg`, import.meta.url), "utf8"));
});

test("shares use the default handshake without the Aqua tile", () => {
  const asset = (name: string) => readFileSync(new URL(`../../../../assets/${name}.svg`, import.meta.url), "utf8");
  const icon = asset("icon");
  const mark = asset("handshake");
  assert.ok(!mark.includes("#85ced1"));
  assert.equal(mark, icon.replace('<rect width="128" height="128" fill="#85ced1"/>', ""));
});

test("unknown icon cookies never become paths", () => {
  for (const value of [null, "", "../people-aqua", "agents-aqua/foo", "team-unknown", "team-aqua.svg", "team-aqua\n", "constructor", 2]) {
    assert.equal(isAppIcon(value), false);
    assert.equal(iconFor(value), "team-aqua");
  }
});
