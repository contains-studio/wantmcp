/** Where the extension talks to. The test build (scripts/build.mjs --test) points both at the local mock API. */
declare const __API_ORIGIN__: string;
declare const __AUTH_ORIGIN__: string;

export const API_ORIGIN: string = typeof __API_ORIGIN__ === "string" ? __API_ORIGIN__ : "https://api.wantmcp.com";
export const AUTH_ORIGIN: string = typeof __AUTH_ORIGIN__ === "string" ? __AUTH_ORIGIN__ : "https://mcp.wantmcp.com";

/** The extension's first-party OAuth client on the server (SPEC 35): what it adds is the person's own. */
export const CLIENT_ID = "wantmcp-chrome";
export const SCOPE = "lists:write offline_access";
