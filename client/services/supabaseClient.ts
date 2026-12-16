/**
 * Shared read-only Supabase configuration and request helpers (browser-safe).
 *
 * Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Vite env (e.g.
 * `.env` locally or GitHub Actions repository variables in CI), falling back
 * to the public project URL and anon key when unset. Both values are public
 * client credentials by design; row-level security protects the database.
 */

export const DEFAULT_SUPABASE_URL = "https://vgofxfjbcaplgrhodxmn.supabase.co";
export const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnb2Z4ZmpiY2FwbGdyaG9keG1uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1MjE3MjEsImV4cCI6MjA4OTA5NzcyMX0.iRI_xV4Eqfc5i5D8EYDNMZWcXRkLYaItG13H0QgAMiw";

export const DEFAULT_TIMEOUT_MS = 8000;

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  fromEnv: {
    url: boolean;
    anonKey: boolean;
  };
}

/** Resolves the active Supabase URL (no trailing slash) and anon/publishable key. */
export function getSupabaseConfig(): SupabaseConfig {
  // Direct `import.meta.env.VITE_*` references are required for Vite's
  // build-time static replacement in production bundles.
  const rawUrl = import.meta.env.VITE_SUPABASE_URL;
  const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const envUrl =
    typeof rawUrl === "string" ? rawUrl.trim().replace(/\/+$/, "") : "";
  const envKey = typeof rawKey === "string" ? rawKey.trim() : "";
  return {
    url: envUrl || DEFAULT_SUPABASE_URL,
    anonKey: envKey || DEFAULT_SUPABASE_ANON_KEY,
    fromEnv: {
      url: envUrl.length > 0,
      anonKey: envKey.length > 0,
    },
  };
}

/** True for three-segment legacy JWT keys (`eyJ...`), false for `sb_publishable_...`. */
export function isJwtKey(key: string): boolean {
  return key.split(".").length === 3;
}

/**
 * Headers for Supabase PostgREST (`/rest/v1/*`).
 * Only attaches `Authorization: Bearer` for JWT keys; `sb_publishable_` keys
 * are authenticated via `apikey` alone.
 */
export function getSupabaseRestHeaders(
  anonKey = getSupabaseConfig().anonKey,
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: anonKey,
    Accept: "application/json",
  };
  if (isJwtKey(anonKey)) {
    headers.Authorization = `Bearer ${anonKey}`;
  }
  return headers;
}

/**
 * Headers for the shared `rapidapi` Edge Function (`verify_jwt: true`).
 * Intentionally omits `apikey` because that function's CORS header list only
 * allows `Content-Type, Authorization`.
 */
export function getRapidApiFunctionHeaders(
  anonKey = getSupabaseConfig().anonKey,
): Record<string, string> {
  if (!isJwtKey(anonKey)) {
    throw new Error(
      "Supabase rapidapi function requires a legacy JWT anon key (verify_jwt enabled)",
    );
  }
  return {
    Authorization: `Bearer ${anonKey}`,
  };
}

async function readErrorDetail(res: Response): Promise<string> {
  try {
    if (typeof res.text === "function") {
      const text = (await res.text()).trim();
      if (!text) return "";
      try {
        const parsed = JSON.parse(text) as Record<string, unknown>;
        const msg = parsed?.message ?? parsed?.error_description ?? parsed?.error;
        if (typeof msg === "string" && msg.trim()) return msg.trim().slice(0, 180);
      } catch {
        // Not JSON; ignore HTML error pages (e.g. static host 404.html).
        if (!text.startsWith("<")) return text.slice(0, 180);
      }
      return "";
    }
    if (typeof res.json === "function") {
      const parsed = (await res.json()) as Record<string, unknown>;
      const msg = parsed?.message ?? parsed?.error_description ?? parsed?.error;
      if (typeof msg === "string" && msg.trim()) return msg.trim().slice(0, 180);
    }
  } catch {
    // Ignore body read failures; status code/text remain intact.
  }
  return "";
}

/**
 * Fetches JSON with an abort timeout, surfacing structured error details and
 * rejecting HTML fallback documents returned by static hosts.
 */
export async function fetchJsonWithTimeout<T>(
  url: string,
  options: {
    headers?: Record<string, string>;
    timeoutMs?: number;
    label?: string;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const { headers, timeoutMs = DEFAULT_TIMEOUT_MS, label = "Request", signal } = options;
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
    });
    if (!res.ok) {
      const statusPart = [res.status, res.statusText].filter(Boolean).join(" ");
      const detail = await readErrorDetail(res);
      throw new Error(
        detail ? `${label} ${statusPart}: ${detail}` : `${label} ${statusPart}`.trim(),
      );
    }
    const contentType = res.headers?.get?.("content-type") ?? "";
    if (contentType && /text\/html/i.test(contentType)) {
      throw new Error(`${label}: received HTML instead of JSON`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
