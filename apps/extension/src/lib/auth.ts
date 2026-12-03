/**
 * Sign-in with The Want MCP's own OAuth: authorization code with PKCE (S256), a public client, the redirect Chrome
 * owns for this extension (https://<id>.chromiumapp.org/). No Chrome APIs here, so it is tested with a fake fetch.
 */

export interface Tokens {
  access_token: string;
  refresh_token: string;
  /** Milliseconds since the epoch. */
  expires_at: number;
}

export interface AuthConfig {
  authOrigin: string;
  clientId: string;
  scope: string;
  redirectUri: string;
  fetch?: typeof fetch;
}

/** The resource the tokens are for: the server names its MCP endpoint, and the REST API accepts the same tokens. */
const resourceOf = (authOrigin: string) => `${authOrigin}/mcp`;

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function randomString(bytes = 32): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomString(48);
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  return { verifier, challenge };
}

export function authorizeUrl(c: AuthConfig, p: { challenge: string; state: string }): string {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: c.clientId,
    redirect_uri: c.redirectUri,
    scope: c.scope,
    state: p.state,
    code_challenge: p.challenge,
    code_challenge_method: "S256",
    resource: resourceOf(c.authOrigin),
  });
  return `${c.authOrigin}/authorize?${q}`;
}

export class AuthError extends Error {
  readonly code: "cancelled" | "denied" | "state" | "server";
  readonly status?: number;
  constructor(message: string, code: AuthError["code"] = "server", status?: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** The code from the address the sign-in page sent the browser back to, after checking it is ours. */
export function codeFrom(redirected: string, c: AuthConfig, state: string): string {
  const u = new URL(redirected);
  if (`${u.origin}${u.pathname}` !== c.redirectUri) throw new AuthError("Sign-in came back to the wrong address", "state");
  if (u.searchParams.get("state") !== state) throw new AuthError("Sign-in didn't match. Try again", "state");
  const err = u.searchParams.get("error");
  if (err === "access_denied") throw new AuthError("You chose not to connect it", "denied");
  if (err) throw new AuthError(u.searchParams.get("error_description") || "Sign-in didn't finish", "server");
  const iss = u.searchParams.get("iss");
  if (iss && iss !== c.authOrigin) throw new AuthError("Sign-in came from the wrong server", "state");
  const code = u.searchParams.get("code");
  if (!code) throw new AuthError("Sign-in didn't finish", "server");
  return code;
}

async function tokenCall(c: AuthConfig, body: Record<string, string>, now: number): Promise<Tokens> {
  const res = await (c.fetch ?? fetch)(`${c.authOrigin}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...body, client_id: c.clientId, resource: resourceOf(c.authOrigin) }),
  });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string; error_description?: string };
  if (!res.ok || !j.access_token) throw new AuthError(j.error_description || j.error || `Sign-in failed (${res.status})`, "server", res.status);
  return { access_token: j.access_token, refresh_token: j.refresh_token ?? body.refresh_token ?? "", expires_at: now + (j.expires_in ?? 3600) * 1000 };
}

export function exchangeCode(c: AuthConfig, code: string, verifier: string, now = Date.now()): Promise<Tokens> {
  return tokenCall(c, { grant_type: "authorization_code", code, redirect_uri: c.redirectUri, code_verifier: verifier }, now);
}

export function refreshTokens(c: AuthConfig, refreshToken: string, now = Date.now()): Promise<Tokens> {
  return tokenCall(c, { grant_type: "refresh_token", refresh_token: refreshToken }, now);
}

/** RFC 7009 at the server's revocation endpoint (the token endpoint). Best effort: signing out clears either way. */
export async function revoke(c: AuthConfig, token: string): Promise<void> {
  await (c.fetch ?? fetch)(`${c.authOrigin}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token, token_type_hint: "refresh_token", client_id: c.clientId }),
  }).catch(() => undefined);
}

/** True when the access token is gone or has under a minute left. */
export const expiring = (t: Tokens, now = Date.now()) => !t.access_token || t.expires_at - 60_000 <= now;
