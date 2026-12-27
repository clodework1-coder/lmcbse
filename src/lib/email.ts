import { Resend } from "resend";
import { STORE_CONFIG } from "@/config/store";
import {
  escapeHtml,
  formatIstDateTime,
  sanitizeHeaderText,
} from "@/lib/order-helpers";

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "";
  return { apiKey, fromEmail };
}

export function isResendConfigured(): boolean {
  const { apiKey, fromEmail } = getResendConfig();
  return Boolean(apiKey && fromEmail);
}

export async function sendPdfDeliveryEmail(params: {
  toEmail: string;
  customerName: string;
  orderCode: string;
  productTitle: string;
  amountInr: number;
  downloadUrl: string;
  expiresHours: number;
}): Promise<{ ok: true; emailId: string } | { ok: false; error: string }> {
  const { apiKey, fromEmail } = getResendConfig();
  if (!apiKey || !fromEmail) {
    return {
      ok: false,
      error: "Resend email service is not configured (missing RESEND_API_KEY or RESEND_FROM_EMAIL).",
    };
  }

  const resend = new Resend(apiKey);
  const safeName = escapeHtml(params.customerName);
  const safeOrder = escapeHtml(params.orderCode);
  const safeProduct = escapeHtml(params.productTitle);
  const safeUrl = escapeHtml(params.downloadUrl);
  const subject = sanitizeHeaderText(
    `Your ${params.productTitle} PDF is ready (${params.orderCode})`
  );

  const html = `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#F8F9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#192822;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9F6;padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E5EBE6;">
            <tr>
              <td style="background:#29483F;padding:24px 28px;color:#FFFFFF;">
                <p style="margin:0;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#E8F875;font-weight:700;">LastMinuteCBSE</p>
                <h1 style="margin:8px 0 0;font-size:22px;line-height:1.25;font-weight:700;">Payment verified — your PDF is ready</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.55;">Hi ${safeName},</p>
                <p style="margin:0 0 20px;font-size:14.5px;line-height:1.6;color:#44564E;">
                  Thank you for ordering from LastMinuteCBSE. Your payment of <strong>₹${params.amountInr}</strong> for <strong>${safeProduct}</strong> has been manually verified.
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F1E8;border-radius:14px;padding:14px 16px;margin-bottom:24px;">
                  <tr>
                    <td style="font-size:12px;color:#5E7068;padding:4px 0;">Order ID</td>
                    <td align="right" style="font-size:13px;font-weight:700;color:#192822;padding:4px 0;font-family:monospace;">${safeOrder}</td>
                  </tr>
                  <tr>
                    <td style="font-size:12px;color:#5E7068;padding:4px 0;">Product</td>
                    <td align="right" style="font-size:13px;font-weight:600;color:#192822;padding:4px 0;">${safeProduct}</td>
                  </tr>
                  <tr>
                    <td style="font-size:12px;color:#5E7068;padding:4px 0;">Amount Verified</td>
                    <td align="right" style="font-size:13px;font-weight:700;color:#192822;padding:4px 0;">₹${params.amountInr}</td>
                  </tr>
                </table>

                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center">
                      <a href="${safeUrl}" style="display:inline-block;background:#29483F;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;padding:14px 28px;border-radius:12px;">
                        Download Your PDF
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:20px 0 0;font-size:12px;line-height:1.55;color:#78988E;">
                  This private download link expires in <strong>${params.expiresHours} hours</strong>. Please save the PDF to your phone or laptop after downloading. If your link expires, reply to this email or write to ${escapeHtml(STORE_CONFIG.supportEmail)} with your Order ID.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;background:#F8F9F6;border-top:1px solid #E5EBE6;text-align:center;font-size:11px;color:#78988E;">
                ${escapeHtml(STORE_CONFIG.disclaimer)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    `Hi ${params.customerName},`,
    "",
    `Your payment of INR ${params.amountInr} for ${params.productTitle} (Order ${params.orderCode}) has been verified.`,
    "",
    `Download your PDF here (expires in ${params.expiresHours} hours):`,
    params.downloadUrl,
    "",
    `Need help? Email ${STORE_CONFIG.supportEmail} with Order ID ${params.orderCode}.`,
    "",
    STORE_CONFIG.disclaimer,
  ].join("\n");

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [params.toEmail],
      subject,
      html,
      text,
      replyTo: STORE_CONFIG.supportEmail,
    });

    if (error || !data?.id) {
      return {
        ok: false,
        error: error?.message || "Resend failed to accept the delivery email.",
      };
    }
    return { ok: true, emailId: data.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email dispatch failed.",
    };
  }
}

export async function sendAdminNewOrderNotification(params: {
  orderCode: string;
  productTitle: string;
  customerName: string;
  customerEmail: string;
  utr: string;
  amountInr: number;
  createdAtIso: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { apiKey, fromEmail } = getResendConfig();
  const notifyTo = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || "";
  if (!apiKey || !fromEmail || !notifyTo) {
    return { ok: false, error: "Admin notification email is not configured." };
  }

  const resend = new Resend(apiKey);
  const { date, time } = formatIstDateTime(params.createdAtIso);
  const adminUrl = `${STORE_CONFIG.siteUrl.replace(/\/$/, "")}/admin`;
  const subject = sanitizeHeaderText(
    `[Pending ₹${params.amountInr}] New UPI Order ${params.orderCode}`
  );

  const html = `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#F8F9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#192822;">
    <div style="max-width:500px;margin:0 auto;background:#FFFFFF;border-radius:16px;padding:24px;border:1px solid #E5EBE6;">
      <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#B45309;">Manual Verification Required</p>
      <h2 style="margin:6px 0 16px;font-size:19px;">New Payment Request — ₹${params.amountInr}</h2>
      <table width="100%" cellpadding="6" cellspacing="0" style="font-size:13.5px;border-collapse:collapse;">
        <tr><td style="color:#64746D;">Order ID</td><td align="right" style="font-family:monospace;font-weight:700;">${escapeHtml(params.orderCode)}</td></tr>
        <tr><td style="color:#64746D;">Product</td><td align="right">${escapeHtml(params.productTitle)}</td></tr>
        <tr><td style="color:#64746D;">Customer</td><td align="right">${escapeHtml(params.customerName)}</td></tr>
        <tr><td style="color:#64746D;">Email</td><td align="right">${escapeHtml(params.customerEmail)}</td></tr>
        <tr><td style="color:#64746D;">UTR / Ref</td><td align="right" style="font-family:monospace;font-weight:700;">${escapeHtml(params.utr)}</td></tr>
        <tr><td style="color:#64746D;">Submitted (IST)</td><td align="right">${escapeHtml(date)} • ${escapeHtml(time)}</td></tr>
      </table>
      <p style="margin:18px 0 0;font-size:12px;color:#64746D;">
        Reminder: Check your actual incoming UPI bank/app transaction history before approving. Never approve based only on a submitted UTR.
      </p>
      <div style="margin-top:18px;">
        <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#29483F;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:13.5px;padding:11px 22px;border-radius:10px;">
          Open Admin Panel
        </a>
      </div>
    </div>
  </body>
</html>`.trim();

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: notifyTo.split(",").map((e) => e.trim()).filter(Boolean),
      subject,
      html,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send notification.",
    };
  }
}
