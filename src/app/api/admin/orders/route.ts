import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi, serializeOrderForRole } from "@/lib/admin-auth";
import { getDelaySeverity } from "@/lib/order-helpers";
import type { AdminStats } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi(["super_admin", "verifier"]);
  if (!auth.ok) return auth.response;

  const { admin } = auth;
  const supabase = getSupabaseAdmin();
  const statusFilter = req.nextUrl.searchParams.get("status")?.trim() || "all";
  const search = req.nextUrl.searchParams.get("q")?.trim().toLowerCase() || "";

  let query = supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  // Payment Verifiers: strictly scoped to pending queue + orders they personally processed
  if (admin.role === "verifier") {
    query = query.or(
      `status.eq.pending_verification,verified_by.eq.${admin.user_id},rejected_by.eq.${admin.user_id}`
    );
  }

  const { data: rows, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Unable to load orders." },
      { status: 500 }
    );
  }

  const allRows = (rows ?? []) as Record<string, unknown>[];
  const nowMs = Date.now();

  let pendingPayments = 0;
  let delayed15Count = 0;
  let overdue30Count = 0;
  let verifiedPayments = 0;
  let totalVerifiedRevenue = 0;
  let deliveredPdfs = 0;
  let rejectedOrders = 0;
  let procSum = 0;
  let procCount = 0;

  for (const r of allRows) {
    const st = String(r.status ?? "");
    const ds = String(r.delivery_status ?? "");
    if (st === "pending_verification") {
      pendingPayments += 1;
      const { severity } = getDelaySeverity(String(r.created_at ?? ""), nowMs);
      if (severity === "overdue") overdue30Count += 1;
      else if (severity === "delayed") delayed15Count += 1;
    } else if (st === "verified") {
      verifiedPayments += 1;
      totalVerifiedRevenue += Number(r.amount_inr ?? 0);
      if (ds === "sent") deliveredPdfs += 1;
    } else if (st === "rejected") {
      rejectedOrders += 1;
    }
    if (typeof r.processing_seconds === "number" && r.processing_seconds >= 0) {
      procSum += r.processing_seconds;
      procCount += 1;
    }
  }

  const stats: AdminStats = {
    totalOrders: allRows.length,
    pendingPayments,
    delayed15Count,
    overdue30Count,
    verifiedPayments,
    deliveredPdfs,
    rejectedOrders,
    avgProcessingSeconds: procCount > 0 ? Math.round(procSum / procCount) : null,
    // Strictly omit revenue analytics for verifiers
    ...(admin.role === "super_admin" ? { totalVerifiedRevenue } : {}),
  };

  // Apply filter & search in memory over authorized rows
  const filtered = allRows.filter((r) => {
    if (statusFilter === "pending" && r.status !== "pending_verification") {
      return false;
    }
    if (statusFilter === "verified" && r.status !== "verified") return false;
    if (statusFilter === "rejected" && r.status !== "rejected") return false;
    if (
      statusFilter === "failed_delivery" &&
      !(r.status === "verified" && r.delivery_status === "failed")
    ) {
      return false;
    }
    if (search) {
      const hay = [
        r.order_code,
        r.customer_name,
        r.utr,
        // Verifiers cannot search by customer email
        ...(admin.role === "super_admin" ? [r.customer_email] : []),
      ]
        .map((v) => String(v ?? "").toLowerCase())
        .join(" ");
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  // Sort pending oldest-first if requested, otherwise keep newest first
  const serialized = filtered.map((row) =>
    serializeOrderForRole(row, admin.role)
  );

  return NextResponse.json(
    {
      orders: serialized,
      stats,
      role: admin.role,
      serverNowIso: new Date(nowMs).toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
