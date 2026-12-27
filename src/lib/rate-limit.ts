import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";

const memoryBuckets = new Map<string, { start: number; count: number }>();

function checkMemoryLimit(
  key: string,
  windowSeconds: number,
  maxRequests: number
): boolean {
  const now = Date.now();
  const existing = memoryBuckets.get(key);
  if (!existing || now - existing.start >= windowSeconds * 1000) {
    memoryBuckets.set(key, { start: now, count: 1 });
    return true;
  }
  if (existing.count >= maxRequests) return false;
  existing.count += 1;
  return true;
}

/**
 * Checks rate limit via Supabase atomic Postgres RPC when available
 * (serverless-safe across instances), falling back to process memory.
 */
export async function checkRateLimit(params: {
  key: string;
  windowSeconds: number;
  maxRequests: number;
}): Promise<boolean> {
  if (isSupabaseAdminConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase.rpc("check_rate_limit", {
        p_key: params.key,
        p_window_seconds: params.windowSeconds,
        p_max_requests: params.maxRequests,
      });
      if (!error && typeof data === "boolean") {
        return data;
      }
    } catch {
      // Fall through to in-memory limiter
    }
  }
  return checkMemoryLimit(
    params.key,
    params.windowSeconds,
    params.maxRequests
  );
}
