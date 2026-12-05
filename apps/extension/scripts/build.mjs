// Builds the extension into dist/ (what ships) or, with --test, dist-test/ (pointed at the local mock API, and allowed to
// read the test pages, which a click would allow in real use).
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const test = process.argv.includes("--test");
const out = join(root, test ? "dist-test" : "dist");
const mock = process.env.MOCK_ORIGIN || "http://127.0.0.1:47431";

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const common = {
  bundle: true,
  target: "chrome116",
  logLevel: "warning",
  legalComments: "none",
  define: test ? { __API_ORIGIN__: JSON.stringify(mock), __AUTH_ORIGIN__: JSON.stringify(mock) } : {},
};
await build({ ...common, entryPoints: { popup: join(root, "src/popup.ts"), background: join(root, "src/background.ts") }, outdir: out, format: "esm" });
await build({ ...common, entryPoints: { reader: join(root, "src/reader/inject.ts") }, outdir: out, format: "iife" });

cpSync(join(root, "static"), out, { recursive: true });
const manifest = JSON.parse(readFileSync(join(root, "static/manifest.json"), "utf8"));
if (test) {
  manifest.name += " (test)";
  manifest.host_permissions = ["<all_urls>"];
}
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`built ${manifest.name} ${manifest.version} → ${out}`);
