import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi, serializeOrderForRole } from "@/lib/admin-auth";
import { formatIstDateTime } from "@/lib/order-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RejectSchema = z.object({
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

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = RejectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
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
    return NextResponse.json(
      {
        error: `This order was already processed by ${actor}${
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

  const { data: updated, error } = await supabase
    .from("orders")
    .update({
      status: "rejected",
      rejected_at: now.toISOString(),
      rejected_by: auth.admin.user_id,
      rejected_by_name: auth.admin.display_name,
      rejected_by_role: auth.admin.role,
      processing_seconds: processingSeconds,
      admin_note: parsed.data.adminNote || "Payment not found in UPI statement.",
    })
    .eq("id", id)
    .eq("status", "pending_verification")
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Another admin just processed this order. Refreshing now." },
      { status: 409 }
    );
  }

  await supabase.from("order_events").insert({
    order_id: id,
    event_type: "payment_rejected",
    actor_user_id: auth.admin.user_id,
    actor_name: auth.admin.display_name,
    actor_role: auth.admin.role,
    details: {
      processing_seconds: processingSeconds,
      note: parsed.data.adminNote || null,
    },
  });

  return NextResponse.json({
    ok: true,
    order: serializeOrderForRole(
      updated as Record<string, unknown>,
      auth.admin.role
    ),
  });
}
