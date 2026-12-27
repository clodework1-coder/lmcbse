import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi, serializeOrderForRole } from "@/lib/admin-auth";
import { formatIstDateTime } from "@/lib/order-helpers";
import { dispatchOrderPdfEmail } from "@/lib/order-delivery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ApproveSchema = z.object({
  confirmManualCheck: z.literal(true, {
    message:
      "You must confirm you manually checked your UPI transaction history before approving.",
  }),
  adminNote: z.string().trim().max(400).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(["super_admin", "verifier"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ApproveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Approval confirmation required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  // Read created_at first so we can compute accurate processing_seconds
  const { data: current } = await supabase
    .from("orders")
    .select(
      "id, status, created_at, verified_by_name, verified_at, rejected_by_name, rejected_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (!current) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (current.status !== "pending_verification") {
    const actor = current.verified_by_name || current.rejected_by_name || "another admin";
    const whenIso = current.verified_at || current.rejected_at;
    const when = whenIso ? formatIstDateTime(whenIso) : null;
    const label = current.status === "verified" ? "verified" : "rejected";
    return NextResponse.json(
      {
        error: `This order was already ${label} by ${actor}${
          when ? ` on ${when.date} at ${when.time}` : ""
        }.`,
      },
      { status: 409 }
    );
  }

  const now = new Date();
  const createdMs = new Date(current.created_at).getTime();
  const processingSeconds = Number.isNaN(createdMs)
    ? null
    : Math.max(0, Math.round((now.getTime() - createdMs) / 1000));

  // Atomic conditional update prevents two admins from approving the same order!
  const { data: locked, error: lockErr } = await supabase
    .from("orders")
    .update({
      status: "verified",
      verified_at: now.toISOString(),
      verified_by: auth.admin.user_id,
      verified_by_name: auth.admin.display_name,
      verified_by_role: auth.admin.role,
      processing_seconds: processingSeconds,
      admin_note: parsed.data.adminNote || null,
    })
    .eq("id", id)
    .eq("status", "pending_verification")
    .select("*")
    .maybeSingle();

  if (lockErr || !locked) {
    return NextResponse.json(
      {
        error:
          "Another admin just processed this order. Refreshing the queue now.",
      },
      { status: 409 }
    );
  }

  await supabase.from("order_events").insert({
    order_id: id,
    event_type: "payment_verified",
    actor_user_id: auth.admin.user_id,
    actor_name: auth.admin.display_name,
    actor_role: auth.admin.role,
    details: {
      processing_seconds: processingSeconds,
      manual_check_confirmed: true,
      note: parsed.data.adminNote || null,
    },
  });

  // Trigger automatic Resend PDF delivery right after verification
  const delivery = await dispatchOrderPdfEmail({
    orderId: id,
    actor: auth.admin,
    isResend: false,
  });

  const { data: refreshed } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json({
    ok: true,
    order: serializeOrderForRole(
      (refreshed ?? locked) as Record<string, unknown>,
      auth.admin.role
    ),
    delivery: {
      status: delivery.deliveryStatus,
      // Do not leak email internals/addresses to verifiers
      ...(auth.admin.role === "super_admin" && delivery.error
        ? { error: delivery.error }
        : {}),
    },
  });
}
