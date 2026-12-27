import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi, serializeOrderForRole } from "@/lib/admin-auth";
import { dispatchOrderPdfEmail } from "@/lib/order-delivery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Only Super Admin may resend PDF emails (verifiers do not have customer email access)
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data: order } = await supabase
    .from("orders")
    .select("id, status, delivery_status")
    .eq("id", id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status !== "verified") {
    return NextResponse.json(
      { error: "Only verified orders can receive PDF emails." },
      { status: 400 }
    );
  }

  const result = await dispatchOrderPdfEmail({
    orderId: id,
    actor: auth.admin,
    isResend: true,
  });

  const { data: updated } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json(
    {
      ok: result.ok,
      order: updated
        ? serializeOrderForRole(updated as Record<string, unknown>, auth.admin.role)
        : null,
      delivery: {
        status: result.deliveryStatus,
        error: result.error,
      },
    },
    { status: result.ok ? 200 : 502 }
  );
}
