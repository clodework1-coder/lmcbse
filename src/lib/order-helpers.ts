import crypto from "node:crypto";

const ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateOrderCode(year = 2027): string {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += ORDER_ALPHABET[bytes[i] % ORDER_ALPHABET.length];
  }
  return `LMC-${year}-${suffix}`;
}

export function generateDownloadToken(): {
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  return { rawToken, tokenHash: hashToken(rawToken) };
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function hashIdentifier(value: string): string {
  const salt =
    process.env.RATE_LIMIT_SALT?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 16) ||
    "lmc-fallback-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${value.trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 32);
}

export function normalizeUtr(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

export function sanitizeHeaderText(raw: string): string {
  return raw.replace(/[\r\n\t\0]+/g, " ").trim();
}

export function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatIstDateTime(iso: string): { date: string; time: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return { date: "—", time: "—" };
  const date = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt);
  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(dt);
  return { date, time };
}

export function formatDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }
  const s = Math.floor(seconds);
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const remSec = s % 60;
  if (mins < 60) return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export type DelaySeverity = "normal" | "delayed" | "overdue";

export function getDelaySeverity(
  createdAtIso: string,
  nowMs = Date.now()
): { severity: DelaySeverity; elapsedMinutes: number; elapsedSeconds: number } {
  const createdMs = new Date(createdAtIso).getTime();
  if (Number.isNaN(createdMs)) {
    return { severity: "normal", elapsedMinutes: 0, elapsedSeconds: 0 };
  }
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - createdMs) / 1000));
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes >= 30) {
    return { severity: "overdue", elapsedMinutes, elapsedSeconds };
  }
  if (elapsedMinutes >= 15) {
    return { severity: "delayed", elapsedMinutes, elapsedSeconds };
  }
  return { severity: "normal", elapsedMinutes, elapsedSeconds };
}

export function getDownloadLinkTtlHours(): number {
  const raw = Number.parseInt(
    process.env.DOWNLOAD_LINK_TTL_HOURS?.trim() || "72",
    10
  );
  return Number.isFinite(raw) && raw >= 1 && raw <= 720 ? raw : 72;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
