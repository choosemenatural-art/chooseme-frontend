import axios from "axios";

/** Backend origin, e.g. https://chooseme-backend.onrender.com (no trailing /api). */
export const API_BASE = process.env.NEXT_PUBLIC_API_URL
  ? process.env.NEXT_PUBLIC_API_URL.replace("/api", "").replace(/\/$/, "")
  : "http://localhost:5000";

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
 * GET `${API_BASE}${path}` with de-duplication: concurrent callers share one
 * request, and a response younger than FRESH_MS is reused without a request.
 */
export function cachedGet<T = any>(path: string): Promise<T> {
  const entry = memory.get(path);
  if (entry && Date.now() - entry.t < FRESH_MS) return Promise.resolve(entry.data as T);

  const pending = inflight.get(path);
  if (pending) return pending as Promise<T>;

  const request = axios
    .get(`${API_BASE}${path}`)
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
