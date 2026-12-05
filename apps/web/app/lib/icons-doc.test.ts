import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const WEB_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const REPO_ROOT = resolve(WEB_DIR, "../..");
const STICKERS_DIR = resolve(WEB_DIR, "public/stickers");
const BRANDS_DIR = resolve(WEB_DIR, "public/brands");
const STICKER_COMPONENT = resolve(WEB_DIR, "app/components/Sticker.tsx");
const ICONS_DOC = resolve(REPO_ROOT, "docs/icons.md");

function readStickerNames(): string[] {
  const source = readFileSync(STICKER_COMPONENT, "utf8");
  const match = source.match(/export type StickerName =([\s\S]*?);/);
  assert.ok(match, "Could not locate StickerName union in Sticker.tsx");
  return [...match[1].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]).sort();
}

test("public/stickers SVG files and StickerName union stay in 1:1 parity", () => {
  const diskStickers = readdirSync(STICKERS_DIR)
    .filter((file) => file.endsWith(".svg"))
    .map((file) => file.slice(0, -4))
    .sort();
  const unionStickers = readStickerNames();
  assert.deepEqual(unionStickers, diskStickers);
});

test("docs/icons.md lists every sticker file and every third-party brand asset", () => {
  assert.ok(existsSync(ICONS_DOC), "docs/icons.md must exist");
  const doc = readFileSync(ICONS_DOC, "utf8");

  const diskStickers = readdirSync(STICKERS_DIR)
    .filter((file) => file.endsWith(".svg"))
    .sort();
  for (const file of diskStickers) {
    assert.ok(doc.includes(`apps/web/public/stickers/${file}`), `Missing sticker in docs/icons.md: ${file}`);
  }

  const brandFiles = readdirSync(BRANDS_DIR)
    .filter((file) => file !== "NOTICE.md" && !file.startsWith("."))
    .sort();
  for (const file of brandFiles) {
    assert.ok(doc.includes(file), `Missing brand asset in docs/icons.md: ${file}`);
  }
});

test("AGENTS.md and CLAUDE.md exist at repo root and link to docs/icons.md", () => {
  for (const entry of ["AGENTS.md", "CLAUDE.md"]) {
    const filePath = resolve(REPO_ROOT, entry);
    assert.ok(existsSync(filePath), `${entry} must exist at repo root`);
    const content = readFileSync(filePath, "utf8");
    assert.ok(content.includes("docs/icons.md"), `${entry} must link to docs/icons.md`);
  }
});
