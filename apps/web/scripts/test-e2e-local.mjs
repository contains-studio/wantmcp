/**
 * The e2e suite on this machine as CI runs it, but side by side: the shards at once, each with its own dev server
 * (port), mock and output folder. About 2.6 minutes for the whole suite against 9.7 one after another (test audit,
 * 28 Nov 2026).
 *
 *   pnpm test:e2e:local                       # 6 shards, ports 5201-5206
 *   pnpm test:e2e:local -- --shards 4         # fewer shards (and dev servers)
 *   pnpm test:e2e:local -- --port 5301        # another first port, if 5201-5206 are taken
 *   pnpm test:e2e:local -- e2e/routines.spec.ts   # anything else goes to Playwright as is
 *
 * The dev servers start STAGGER_MS apart: the local Workers runtime locks its database while it starts, and six
 * started together fail to come up. Each shard's output is in test-results/shard-<n>/ and its log in
 * test-results/shard-<n>.log; the summary lists every shard's result, and the exit code is non-zero if any failed.
 */
import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync } from "node:fs";

const STAGGER_MS = 8_000;
const args = process.argv.slice(2);
const take = (flag, fallback) => {
  const at = args.indexOf(flag);
  if (at < 0) return fallback;
  const value = Number(args[at + 1]);
  args.splice(at, 2);
  return value;
};
const shards = take("--shards", 6);
const firstPort = take("--port", 5201);
mkdirSync("test-results", { recursive: true });

const started = Date.now();
const runs = [];
for (let n = 1; n <= shards; n++) {
  if (n > 1) await new Promise((r) => setTimeout(r, STAGGER_MS));
  const log = `test-results/shard-${n}.log`;
  const out = createWriteStream(log);
  const child = spawn("npx", ["playwright", "test", `--shard=${n}/${shards}`, `--output=test-results/shard-${n}`, "--reporter=line", ...args], {
    env: { ...process.env, E2E_PORT: String(firstPort + n - 1) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.pipe(out);
  child.stderr.pipe(out);
  console.log(`shard ${n}/${shards} on port ${firstPort + n - 1} (log: ${log})`);
  runs.push(new Promise((resolve) => child.on("close", (code) => resolve({ n, code, log }))));
}

const results = await Promise.all(runs);
let failed = 0;
for (const { n, code, log } of results.sort((a, b) => a.n - b.n)) {
  // The lines Playwright ends with: counts, and the names of failing tests.
  const text = readFileSync(log, "utf8").split("\n").filter((l) => !l.startsWith("[WebServer]"));
  const summary = text.filter((l) => /^\s+\d+ (passed|failed|flaky|skipped|did not run)|^\s+\[\w+\] › /.test(l));
  console.log(`\nshard ${n}: ${code === 0 ? "ok" : `exit ${code}`}`);
  for (const l of summary) console.log(`  ${l.trim()}`);
  if (code !== 0) failed++;
}
console.log(`\n${shards} shards in ${((Date.now() - started) / 60_000).toFixed(1)} min${failed ? `, ${failed} failed` : ", all passed"}`);
process.exit(failed ? 1 : 0);
