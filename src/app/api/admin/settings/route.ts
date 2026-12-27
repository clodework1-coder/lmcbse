import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getStoreSettingsServer,
  isServerPaymentsApproved,
} from "@/lib/store-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UpdateSettingsSchema = z.object({
  verification_eta: z.string().trim().min(3).max(60).optional(),
  live_payments_enabled: z.boolean().optional(),
  upi_id: z.string().trim().max(120).optional(),
  upi_recipient_name: z.string().trim().max(120).optional(),
  upi_qr_image_url: z.string().trim().max(500).optional(),
});

export async function GET() {
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  const settings = await getStoreSettingsServer();
  return NextResponse.json({
    settings,
    envApproved: isServerPaymentsApproved(),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = UpdateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings." },
      { status: 400 }
    );
  }

  const qrUrl = parsed.data.upi_qr_image_url;
  if (qrUrl && qrUrl.length > 0) {
    const isSafeRelative = qrUrl.startsWith("/images/");
    let isSafeHttps = false;
    try {
      const u = new URL(qrUrl);
      isSafeHttps = u.protocol === "https:";
    } catch {
      isSafeHttps = false;
    }
    if (!isSafeRelative && !isSafeHttps) {
      return NextResponse.json(
        { error: "QR image URL must be an https:// URL or /images/... path." },
        { status: 400 }
      );
    }
  }

  const supabase = getSupabaseAdmin();
  const updatePayload: Record<string, unknown> = {
    id: 1,
    updated_by: auth.admin.user_id,
    ...parsed.data,
  };

  const { data, error } = await supabase
    .from("store_settings")
    .upsert(updatePayload, { onConflict: "id" })
    .select(
      "verification_eta, live_payments_enabled, upi_id, upi_recipient_name, upi_qr_image_url, updated_at"
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    settings: data,
    envApproved: isServerPaymentsApproved(),
  });
}
