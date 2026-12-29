import { AsyncLocalStorage } from "node:async_hooks";
import type { UserSelf } from "./types";

export interface ApiCallTrace {
  path: string;
  method: string;
  startMs: number;
  endMs: number;
  status: number;
}

/** Per-request trace: the error reference, W3C trace context, upstream timings, waitUntil, and /me memoization. */
export interface RequestTrace {
  ref: string;
  upstreamRequestId: string | null;
  traceparent: string;
  startedAt: number;
  waitUntil?: (p: Promise<unknown>) => void;
  apiCalls: ApiCallTrace[];
  mePromise?: Promise<UserSelf | null>;
  /** Session token that `mePromise` belongs to, preventing cross-session contamination. */
  meToken?: string;
  /** Mock-only send hook (ignored outside API_BASE_URL=mock) used by deterministic latency benchmarks. */
  mockSend?: (req: Request, next: (req: Request) => Promise<Response>) => Promise<Response>;
}

const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/;
const ZERO_TRACE_ID = "00000000000000000000000000000000";
const ZERO_SPAN_ID = "0000000000000000";

function randomNonZeroHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  if (bytes.every((b) => b === 0)) bytes[byteCount - 1] = 1;
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Validate an incoming W3C traceparent (`00-<32hex>-<16hex>-<2hex>`, non-zero ids) or mint a fresh sampled one. */
export function resolveTraceparent(incoming?: string | null): string {
  const candidate = incoming?.trim() ?? "";
  const match = TRACEPARENT_RE.exec(candidate);
  if (match && match[1] !== ZERO_TRACE_ID && match[2] !== ZERO_SPAN_ID) {
    return candidate;
  }
  return `00-${randomNonZeroHex(16)}-${randomNonZeroHex(8)}-01`;
}

export function createTrace(options: {
  ref: string;
  traceparent?: string | null;
  waitUntil?: (p: Promise<unknown>) => void;
  startedAt?: number;
  mockSend?: RequestTrace["mockSend"];
}): RequestTrace {
  return {
    ref: options.ref,
    upstreamRequestId: null,
    traceparent: resolveTraceparent(options.traceparent),
    startedAt: options.startedAt ?? performance.now(),
    waitUntil: options.waitUntil,
    apiCalls: [],
    ...(options.mockSend ? { mockSend: options.mockSend } : {}),
  };
}

/**
 * Count sequential upstream stages from overlapping `[startMs, endMs]` intervals (height of the interval poset:
 * maximum length chain where each call starts at or after the previous call finished).
 */
export function countApiStages(calls: ReadonlyArray<Pick<ApiCallTrace, "startMs" | "endMs">>): number {
  if (calls.length === 0) return 0;
  const sorted = [...calls].sort((a, b) => a.endMs - b.endMs || a.startMs - b.startMs);
  let stages = 0;
  let lastEnd = -Infinity;
  let lastNonEmpty = false;
  for (const call of sorted) {
    const nonEmpty = call.endMs > call.startMs;
    if (stages === 0 || call.startMs > lastEnd || (call.startMs === lastEnd && lastNonEmpty)) {
      stages += 1;
      lastEnd = call.endMs;
      lastNonEmpty = nonEmpty;
    }
  }
  return stages;
}

/** Wall time spent waiting on upstream API calls (union of overlapping `[startMs, endMs]` intervals). */
export function apiWallDurationMs(calls: ReadonlyArray<Pick<ApiCallTrace, "startMs" | "endMs">>): number {
  if (calls.length === 0) return 0;
  const sorted = [...calls].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  let total = 0;
  let start = sorted[0]!.startMs;
  let end = Math.max(start, sorted[0]!.endMs);
  for (let i = 1; i < sorted.length; i++) {
    const c = sorted[i]!;
    const cEnd = Math.max(c.startMs, c.endMs);
    if (c.startMs <= end) {
      if (cEnd > end) end = cEnd;
    } else {
      total += end - start;
      start = c.startMs;
      end = cEnd;
    }
  }
  return total + (end - start);
}

/** Format a `Server-Timing` header summarizing SSR and upstream API duration, call count, and sequential stages. */
export function serverTimingHeader(trace: Pick<RequestTrace, "startedAt" | "apiCalls">, now = performance.now()): string {
  const ssrMs = Math.max(0, now - trace.startedAt);
  const apiMs = Math.max(0, apiWallDurationMs(trace.apiCalls));
  const stages = countApiStages(trace.apiCalls);
  return `ssr;dur=${ssrMs.toFixed(1)}, api;dur=${apiMs.toFixed(1)};desc="calls=${trace.apiCalls.length},stages=${stages}"`;
}

export const requestTrace = new AsyncLocalStorage<RequestTrace>();

export function currentTrace(): RequestTrace | undefined {
  return requestTrace.getStore();
}
