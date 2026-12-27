import { STORE_CONFIG } from "@/config/store";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { sendPdfDeliveryEmail } from "@/lib/email";
import {
  generateDownloadToken,
  getDownloadLinkTtlHours,
} from "@/lib/order-helpers";
import type { AuthenticatedAdmin } from "@/lib/admin-auth";

/**
 * Generates a fresh expiring download token, updates the order, sends the
 * branded Resend email, and marks delivered ONLY after Resend succeeds.
 */
export async function dispatchOrderPdfEmail(params: {
  orderId: string;
  actor: AuthenticatedAdmin;
  isResend: boolean;
}): Promise<{
  ok: boolean;
  deliveryStatus: "sent" | "failed";
  error?: string;
  emailId?: string;
}> {
  const supabase = getSupabaseAdmin();

  // Fetch authoritative order state
  const { data: order, error: fetchErr } = await supabase
    .from("orders")
    .select(
      "id, order_code, product_title, customer_name, customer_email, amount_inr, status, delivery_attempts"
    )
    .eq("id", params.orderId)
    .maybeSingle();

  if (fetchErr || !order) {
    return {
      ok: false,
      deliveryStatus: "failed",
      error: "Order not found.",
    };
  }

  if (order.status !== "verified") {
    return {
      ok: false,
      deliveryStatus: "failed",
      error: "PDFs can only be sent for verified orders.",
    };
  }

  const ttlHours = getDownloadLinkTtlHours();
  const { rawToken, tokenHash } = generateDownloadToken();
  const expiresAtIso = new Date(
    Date.now() + ttlHours * 60 * 60 * 1000
  ).toISOString();

  const nextAttempts = Number(order.delivery_attempts ?? 0) + 1;

  // Store hashed token + mark sending before external Resend call
  const { error: prepErr } = await supabase
    .from("orders")
    .update({
      delivery_status: "sending",
      delivery_attempts: nextAttempts,
      download_token_hash: tokenHash,
      download_token_expires_at: expiresAtIso,
      last_delivery_error: null,
    })
    .eq("id", order.id);

  if (prepErr) {
    return {
      ok: false,
      deliveryStatus: "failed",
      error: "Failed to prepare download link.",
    };
  }

  const baseUrl = STORE_CONFIG.siteUrl.replace(/\/$/, "");
  const downloadUrl = `${baseUrl}/api/download/${encodeURIComponent(rawToken)}`;

  const sendResult = await sendPdfDeliveryEmail({
    toEmail: order.customer_email,
    customerName: order.customer_name,
    orderCode: order.order_code,
    productTitle: order.product_title,
    amountInr: Number(order.amount_inr),
    downloadUrl,
    expiresHours: ttlHours,
  });

  if (sendResult.ok) {
    await supabase
      .from("orders")
      .update({
        delivery_status: "sent",
        delivered_at: new Date().toISOString(),
        resend_email_id: sendResult.emailId,
        last_delivery_error: null,
      })
      .eq("id", order.id);

    await supabase.from("order_events").insert({
      order_id: order.id,
      event_type: params.isResend ? "delivery_resent" : "delivery_sent",
      actor_user_id: params.actor.user_id,
      actor_name: params.actor.display_name,
      actor_role: params.actor.role,
      details: {
        resend_email_id: sendResult.emailId,
        attempt: nextAttempts,
        expires_at: expiresAtIso,
      },
    });

    return { ok: true, deliveryStatus: "sent", emailId: sendResult.emailId };
  }

  // Mark failed honestly so admin can retry via "Resend PDF"
  await supabase
    .from("orders")
    .update({
      delivery_status: "failed",
      last_delivery_error: sendResult.error.slice(0, 500),
    })
    .eq("id", order.id);

  await supabase.from("order_events").insert({
    order_id: order.id,
    event_type: "delivery_failed",
    actor_user_id: params.actor.user_id,
    actor_name: params.actor.display_name,
    actor_role: params.actor.role,
    details: {
      attempt: nextAttempts,
      error: sendResult.error.slice(0, 300),
    },
  });

  return { ok: false, deliveryStatus: "failed", error: sendResult.error };
}
