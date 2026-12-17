import axios from "axios";

import { BACKEND_ORIGIN, USE_API_PROXY } from "./apiBase";

export { normalizeApiBase, BACKEND_ORIGIN } from "./apiBase";

/** Prefix for API calls: "" (same-origin, proxied) in dev, the backend origin otherwise. */
export const API_BASE = USE_API_PROXY ? "" : BACKEND_ORIGIN;

// Render's free tier can take ~30-50s to wake. Every call site uses the shared
// axios instance (they all import this module), so one default covers them all.
axios.defaults.timeout = 60_000;

/**
 * Background (page-load) fetch failed: the UI keeps its fallback state, so log
 * one short warning instead of console.error, which Next's dev overlay reports
 * as a crash ("Console AxiosError: Network Error").
 */
export function warnFetchFailed(what: string, err: unknown) {
  const detail = axios.isAxiosError(err)
    ? err.response
      ? `HTTP ${err.response.status}`
      : err.code === "ECONNABORTED"
        ? "timed out"
        : "backend unreachable (waking up or offline?)"
    : String(err);
  console.warn(`[Choose Me] Could not load ${what}: ${detail}`);
}

// Public catalogue endpoints (products, categories, banners) are read by several
// components on the same page and again on every navigation. Cache them so each
// is fetched once, and keep a session copy so repeat visits render instantly
// while a fresh copy loads in the background.
const FRESH_MS = 60 * 1000;
const STORAGE_PREFIX = "chooseme_cache:";

type Entry = { t: number; data: unknown };
const memory = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

function readStorage(path: string): Entry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + path);
    return raw ? (JSON.parse(raw) as Entry) : null;
  } catch {
    return null;
  }
}

function writeStorage(path: string, entry: Entry) {
  try {
    sessionStorage.setItem(STORAGE_PREFIX + path, JSON.stringify(entry));
  } catch {
    // Storage full or unavailable: the in-memory cache still works.
  }
}

/** Last known response for `path` (possibly stale), or null. Synchronous. */
export function peekCached<T = any>(path: string): T | null {
  const entry = memory.get(path) ?? readStorage(path);
  if (entry && !memory.has(path)) memory.set(path, entry);
  return (entry?.data as T) ?? null;
}

/**
 * Render free instances cold-start: the first hit can drop the connection or
 * return 502/503, and a burst can hit the rate limiter (429). Retry those with
 * backoff; other 4xx are real answers and fail at once.
 */
const RETRY_DELAYS_MS = [2000, 5000];

async function getWithRetry(url: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await axios.get(url);
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      const retryable = status === undefined || status >= 500 || status === 429;
      if (!retryable || attempt >= RETRY_DELAYS_MS.length) throw err;
      await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
    }
  }
}

/**
 * GET `${API_BASE}${path}` with de-duplication: concurrent callers share one
 * request, and a response younger than FRESH_MS is reused without a request.
 */
export function cachedGet<T = any>(path: string): Promise<T> {
  const entry = memory.get(path);
  if (entry && Date.now() - entry.t < FRESH_MS) return Promise.resolve(entry.data as T);

  const pending = inflight.get(path);
  if (pending) return pending as Promise<T>;

  const request = getWithRetry(`${API_BASE}${path}`)
    .then((res) => {
      const fresh = { t: Date.now(), data: res.data };
      memory.set(path, fresh);
      writeStorage(path, fresh);
      return res.data as T;
    })
    .finally(() => inflight.delete(path));

  inflight.set(path, request);
  return request;
}

/**
 * Calls `apply` with the cached response right away (if any), then again with
 * the network response when it differs. Returns the network promise.
 */
export function loadCached<T = any>(path: string, apply: (data: T) => void): Promise<void> {
  const cached = peekCached<T>(path);
  if (cached) apply(cached);
  return cachedGet<T>(path).then((data) => {
    if (data !== cached) apply(data);
  });
}

export const PRODUCTS_PATH = "/api/v1/products";
export const CATEGORIES_PATH = "/api/v1/categories";
export const BANNERS_PATH = "/api/v1/banners";
