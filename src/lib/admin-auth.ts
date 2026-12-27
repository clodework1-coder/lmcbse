import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/admin";
import type { AdminRole, AdminUserProfile } from "@/lib/types";

export interface AuthenticatedAdmin extends AdminUserProfile {}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return null;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const adminClient = getSupabaseAdmin();
    const { data: profile, error: profileErr } = await adminClient
      .from("admin_users")
      .select("user_id, email, display_name, role, active, created_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileErr || !profile || !profile.active) return null;

    const role: AdminRole =
      profile.role === "super_admin" ? "super_admin" : "verifier";

    return {
      user_id: profile.user_id,
      email: profile.email,
      display_name: profile.display_name || profile.email,
      role,
      active: Boolean(profile.active),
      created_at: profile.created_at,
    };
  } catch {
    return null;
  }
}

export async function requireAdminApi(
  allowedRoles?: AdminRole[]
): Promise<
  | { ok: true; admin: AuthenticatedAdmin }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin backend is not configured." },
        { status: 503 }
      ),
    };
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(admin.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: insufficient role permissions." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin };
}

/**
 * Strips customer email, Resend metadata, and delivery internals for verifiers.
 */
export function serializeOrderForRole(
  row: Record<string, unknown>,
  role: AdminRole
) {
  const base = {
    id: String(row.id ?? ""),
    order_code: String(row.order_code ?? ""),
    product_id: String(row.product_id ?? ""),
    product_title: String(row.product_title ?? ""),
    customer_name: String(row.customer_name ?? ""),
    utr: String(row.utr ?? ""),
    amount_inr: Number(row.amount_inr ?? 0),
    status: String(row.status ?? "pending_verification"),
    delivery_status: String(row.delivery_status ?? "not_sent"),
    admin_note: (row.admin_note as string | null) ?? null,
    verified_at: (row.verified_at as string | null) ?? null,
    verified_by: (row.verified_by as string | null) ?? null,
    verified_by_name: (row.verified_by_name as string | null) ?? null,
    verified_by_role: (row.verified_by_role as string | null) ?? null,
    rejected_at: (row.rejected_at as string | null) ?? null,
    rejected_by: (row.rejected_by as string | null) ?? null,
    rejected_by_name: (row.rejected_by_name as string | null) ?? null,
    rejected_by_role: (row.rejected_by_role as string | null) ?? null,
    processing_seconds:
      typeof row.processing_seconds === "number"
        ? row.processing_seconds
        : null,
    delivered_at: (row.delivered_at as string | null) ?? null,
    delivery_attempts: Number(row.delivery_attempts ?? 0),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };

  if (role === "super_admin") {
    return {
      ...base,
      customer_email: String(row.customer_email ?? ""),
      last_delivery_error: (row.last_delivery_error as string | null) ?? null,
      resend_email_id: (row.resend_email_id as string | null) ?? null,
      download_token_expires_at:
        (row.download_token_expires_at as string | null) ?? null,
      download_count: Number(row.download_count ?? 0),
      last_downloaded_at: (row.last_downloaded_at as string | null) ?? null,
    };
  }

  // Payment Verifier: NEVER expose customer_email or internal email/token metadata
  return base;
}
