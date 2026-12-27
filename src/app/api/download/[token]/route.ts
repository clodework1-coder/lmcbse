import { NextRequest, NextResponse } from "next/server";
import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import { getServerProductById } from "@/lib/store-data";
import { hashToken } from "@/lib/order-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Download is temporarily unavailable. Please contact support." },
      { status: 503 }
    );
  }

  const { token } = await context.params;
  const decoded = decodeURIComponent(token || "").trim();
  if (!decoded || decoded.length < 24 || decoded.length > 128) {
    return NextResponse.json(
      { error: "Invalid download link." },
      { status: 403 }
    );
  }

  const tokenHash = hashToken(decoded);
  const supabase = getSupabaseAdmin();

  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id, product_id, status, download_token_expires_at, download_count"
    )
    .eq("download_token_hash", tokenHash)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: "This download link is invalid or has been replaced." },
      { status: 403 }
    );
  }

  if (order.status !== "verified") {
    return NextResponse.json(
      { error: "This order has not been verified yet." },
      { status: 403 }
    );
  }

  if (
    !order.download_token_expires_at ||
    new Date(order.download_token_expires_at).getTime() < Date.now()
  ) {
    return NextResponse.json(
      {
        error:
          "This download link has expired. Please reply to your delivery email or contact support to request a fresh link.",
      },
      { status: 410 }
    );
  }

  const product = await getServerProductById(order.product_id);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const bucket =
    process.env.SUPABASE_PRIVATE_BUCKET?.trim() || "revision-pdfs";

  // Issue a short-lived 60-second signed URL straight from Supabase private Storage
  const { data: signed, error: signErr } = await supabase.storage
    .from(bucket)
    .createSignedUrl(product.storagePath, 60, {
      download: product.downloadFilename,
    });

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "PDF file is temporarily unavailable. Please contact support." },
      { status: 500 }
    );
  }

  // Track download count cleanly
  await supabase
    .from("orders")
    .update({
      download_count: Number(order.download_count ?? 0) + 1,
      last_downloaded_at: new Date().toISOString(),
    })
    .eq("id", order.id);

  const response = NextResponse.redirect(signed.signedUrl, { status: 302 });
  response.headers.set("Cache-Control", "private, no-store, no-cache");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
