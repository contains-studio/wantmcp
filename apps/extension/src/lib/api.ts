/** The REST calls the popup makes, with the sign-in's access token, refreshed when it runs out. */
import { AuthError, expiring, refreshTokens, type AuthConfig, type Tokens } from "./auth.ts";

export type ListFormat = "shopping" | "tasks" | "research";

export interface ListSummary {
  id: string;
  url: string;
  title: string;
  format: ListFormat;
  visibility: "public" | "private";
}

export interface Field {
  key: string;
  type: "number" | "date" | "choice" | "link";
  options: string[];
}

export interface Item {
  id: string;
  list_id: string;
  url: string;
  text: string;
}

export interface Entry {
  id: string;
  item_id: string;
  title: string;
}

export interface Who {
  actor: { kind: string; name?: string; handle?: string };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;
  constructor(message: string, status: number, code: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface TokenStore {
  get(): Promise<Tokens | null>;
  set(t: Tokens | null): Promise<void>;
}

export class Api {
  private apiOrigin: string;
  private auth: AuthConfig;
  private tokens: TokenStore;
  private fetchFn: typeof fetch;
  private refreshing: Promise<string | null> | null = null;
  constructor(apiOrigin: string, auth: AuthConfig, tokens: TokenStore, fetchFn: typeof fetch = (...a) => fetch(...a)) {
    this.apiOrigin = apiOrigin;
    this.auth = auth;
    this.tokens = tokens;
    this.fetchFn = fetchFn;
  }

  /** A token that is good for the next minute, refreshed if needed; null when signed out (or the refresh is refused). */
  private async token(failedToken?: string): Promise<string | null> {
    const t = await this.tokens.get();
    if (!t) return null;
    if (t.access_token !== failedToken && !expiring(t)) return t.access_token;
    if (!t.refresh_token) return null;
    if (!this.refreshing) {
      // One refresh at a time across the popup and the service worker too: the server rotates refresh tokens, so a second
      // refresh with the same one would leave a stale token stored. Inside the lock, someone else may already have done it.
      this.refreshing = withLock("wantmcp-refresh", async () => {
        try {
          const now = await this.tokens.get();
          if (!now) return null;
          if (now.access_token !== t.access_token && !expiring(now)) return now.access_token;
          if (!now.refresh_token) return null;
          const next = await refreshTokens({ ...this.auth, fetch: this.auth.fetch ?? this.fetchFn }, now.refresh_token);
          await this.tokens.set(next);
          return next.access_token;
        } catch (e) {
          // Only clear stored sign-in when the server explicitly rejects the grant/client (4xx); keep tokens across transient 5xx/offline failures.
          if (e instanceof AuthError && e.status !== undefined && e.status >= 400 && e.status < 500) {
            await this.tokens.set(null);
            return null;
          }
          throw e;
        } finally {
          this.refreshing = null;
        }
      });
    }
    return this.refreshing;
  }

  async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    let failedToken: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await this.token(failedToken);
      if (!token) throw new ApiError("You're signed out", 401, "signed_out");
      const res = await this.fetchFn(`${this.apiOrigin}/v1${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      if (res.status === 401 && attempt === 0) {
        failedToken = token;
        continue;
      }
      const j = (await res.json().catch(() => null)) as { error?: { code: string; message: string; details?: Record<string, unknown> } } | null;
      if (!res.ok) {
        if (res.status === 401) await this.tokens.set(null);
        throw new ApiError(j?.error?.message ?? `Something went wrong (${res.status})`, res.status, j?.error?.code ?? "error", j?.error?.details);
      }
      return j as T;
    }
    throw new ApiError("You're signed out", 401, "signed_out");
  }

  whoami = () => this.call<Who>("GET", "/whoami");
  lists = () => this.call<ListSummary[]>("GET", "/me/lists");
  /** The list's own fields; none when the server doesn't show fields to this caller. */
  fields = async (listId: string): Promise<Field[]> => {
    try {
      return (await this.call<{ fields: Field[] }>("GET", `/lists/${encodeURIComponent(listId)}/fields`)).fields ?? [];
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return [];
      throw e;
    }
  };
  addItem = (listId: string, body: Record<string, unknown>) => this.call<Item & { entry?: Entry }>("POST", `/lists/${encodeURIComponent(listId)}/items`, body);
  addEntry = (itemId: string, body: Record<string, unknown>) => this.call<Entry>("POST", `/items/${encodeURIComponent(itemId)}/entries`, body);
  deleteItem = (itemId: string) => this.call<unknown>("DELETE", `/items/${encodeURIComponent(itemId)}`);
}

const queues = new Map<string, Promise<unknown>>();

/** Runs `fn` alone across the extension's pages and service worker (Web Locks); within this context where they don't exist. */
function withLock<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const locks = (globalThis.navigator as Navigator | undefined)?.locks;
  if (locks) return locks.request(name, fn) as Promise<T>;
  const run = (queues.get(name) ?? Promise.resolve()).then(fn, fn);
  queues.set(name, run.catch(() => undefined));
  return run;
}
