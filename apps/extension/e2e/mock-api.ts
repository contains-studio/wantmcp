/**
 * The REST and token calls the extension makes, answered from memory with the server's shapes (SPEC 35), for the
 * end-to-end test. Every request is logged so the test can check what was sent.
 */
import { createServer, type Server } from "node:http";

export interface Logged {
  method: string;
  path: string;
  auth: string;
  body: unknown;
}

const LISTS = [
  { id: "lst_office", url: "https://wantmcp.com/l/lst_office", title: "Home office refresh", format: "shopping", visibility: "private" },
  { id: "lst_gifts", url: "https://wantmcp.com/l/lst_gifts", title: "Holiday gifts", format: "shopping", visibility: "public" },
  { id: "lst_jobs", url: "https://wantmcp.com/l/lst_jobs", title: "Weekend jobs", format: "tasks", visibility: "private" },
  { id: "lst_heat", url: "https://wantmcp.com/l/lst_heat", title: "Heat pump or boiler?", format: "research", visibility: "private" },
];
const FIELDS: Record<string, unknown[]> = {
  lst_office: [
    { key: "Room", type: "choice", options: ["Office", "Bedroom"] },
    { key: "Need by", type: "date", options: [] },
  ],
};

export function startMock(port: number): Promise<{ server: Server; log: Logged[]; reset: () => void; tokens: Set<string> }> {
  const log: Logged[] = [];
  const tokens = new Set(["tok"]);
  let products = new Map<string, string>();
  let n = 0;
  const reset = () => {
    log.length = 0;
    products = new Map();
    tokens.clear();
    tokens.add("tok");
  };
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const raw = Buffer.concat(chunks).toString();
    const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
    const send = (status: number, json?: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS" });
      res.end(json === undefined ? "" : JSON.stringify(json));
    };
    if (req.method === "OPTIONS") return send(204);
    let body: unknown = raw;
    try {
      body = req.headers["content-type"]?.includes("json") ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
    } catch {}
    const auth = String(req.headers.authorization ?? "");
    log.push({ method: req.method ?? "", path: url.pathname, auth, body });

    if (url.pathname === "/oauth/token") {
      const b = body as Record<string, string>;
      if (b.grant_type === "refresh_token" && b.refresh_token === "r") {
        tokens.add("tok2");
        return send(200, { access_token: "tok2", refresh_token: "r2", expires_in: 3600, token_type: "bearer" });
      }
      return send(400, { error: "invalid_grant" });
    }
    if (!url.pathname.startsWith("/v1/")) return send(404, { error: { code: "not_found", message: "No route" } });
    if (!tokens.has(auth.replace(/^Bearer /, ""))) return send(401, { error: { code: "unauthorized", message: "Sign in again" } });

    const path = url.pathname.slice(3);
    let m: RegExpMatchArray | null;
    if (req.method === "GET" && path === "/whoami") return send(200, { actor: { kind: "agent", name: "The Want MCP for Chrome", handle: "sam-example" } });
    if (req.method === "GET" && path === "/me/lists") return send(200, LISTS);
    if (req.method === "GET" && (m = path.match(/^\/lists\/([^/]+)\/fields$/))) return send(200, { fields: FIELDS[m[1]!] ?? [] });
    if (req.method === "POST" && (m = path.match(/^\/lists\/([^/]+)\/items$/))) {
      const listId = m[1]!;
      const list = LISTS.find((l) => l.id === listId)!;
      const b = body as { text: string; entry?: { product_url: string; title: string } };
      const id = `itm_${++n}`;
      if (b.entry) {
        const key = `${listId} ${b.entry.product_url}`;
        const have = products.get(key);
        if (have) return send(409, { error: { code: "conflict", message: "This product is already on this list. Post a new price on that entry instead.", details: { entry_id: "ent_x", item_id: have } } });
        products.set(key, id);
      }
      const item = { id, list_id: listId, url: `${list.url}#${id}`, text: b.text };
      return send(201, b.entry ? { ...item, entry: { id: `ent_${n}`, item_id: id, title: b.entry.title } } : item);
    }
    if (req.method === "DELETE" && (m = path.match(/^\/items\/([^/]+)$/))) {
      for (const [k, v] of products) if (v === m[1]) products.delete(k);
      return send(200, { id: m[1], deleted: true });
    }
    return send(404, { error: { code: "not_found", message: `No route for ${req.method} ${url.pathname}` } });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve({ server, log, reset, tokens })));
}
