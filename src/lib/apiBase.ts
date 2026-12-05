// Backend URL helpers. No axios import here so next.config.ts can use it too.

/**
 * Turns NEXT_PUBLIC_API_URL into a clean backend origin (no trailing /api or /).
 * Tolerates the usual env mistakes: surrounding quotes/spaces/"~", a mistyped or
 * doubled protocol ("hhttps://", "https://https://"), or none at all.
 * Localhost defaults to http, everything else to https.
 */
export function normalizeApiBase(raw: string | undefined): string {
  // Strip whitespace, quotes and stray "~" around the value.
  const value = (raw ?? "").replace(/^[\s'"~]+|[\s'"~]+$/g, "");
  if (!value) return "http://localhost:5000";

  const prefix = value.match(/^(?:[a-z]*:?\/\/)+/i)?.[0] ?? "";
  const rest = value.slice(prefix.length).replace(/(?:\/+api)*\/*$/i, ""); // also "/api/api/"
  const lastProtocol = prefix.match(/([a-z]*):?\/\/$/i)?.[1].toLowerCase() ?? "";
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(rest);
  const secure = lastProtocol.endsWith("https") ? true : lastProtocol.endsWith("http") ? false : !isLocal;
  return `${secure ? "https" : "http"}://${rest}`;
}

/** Absolute backend origin, e.g. https://chooseme-backend.onrender.com. Use for /uploads images. */
export const BACKEND_ORIGIN = normalizeApiBase(process.env.NEXT_PUBLIC_API_URL);

/**
 * In development the browser calls same-origin /api/... and next.config.ts
 * rewrites it to BACKEND_ORIGIN, so localhost never makes a cross-origin
 * request (no CORS). Production calls the backend directly. Override with
 * NEXT_PUBLIC_API_PROXY=true|false (e.g. to test the proxy under `next start`).
 */
export const USE_API_PROXY =
  process.env.NEXT_PUBLIC_API_PROXY !== undefined
    ? process.env.NEXT_PUBLIC_API_PROXY === "true"
    : process.env.NODE_ENV === "development";
