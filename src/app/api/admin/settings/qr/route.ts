import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function detectImageType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // PNG signature
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: "png", mime: "image/png" };
  }
  // JPEG signature
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // WebP signature (RIFF....WEBP)
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

/**
 * Uploads the ORIGINAL unmodified UPI QR image straight to Supabase Storage
 * without resizing, compressing, or re-encoding a single pixel.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a PNG, JPG, or WebP QR image." },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > 4 * 1024 * 1024) {
    return NextResponse.json(
      { error: "QR image must be smaller than 4 MB." },
      { status: 400 }
    );
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageType(rawBuffer);
  if (!detected) {
    return NextResponse.json(
      { error: "Only valid PNG, JPEG, or WebP image files are allowed." },
      { status: 400 }
    );
  }

  const filename = `upi-qr-${Date.now()}.${detected.ext}`;
  const bucket =
    process.env.SUPABASE_PUBLIC_ASSETS_BUCKET?.trim() || "store-assets";

  const supabase = getSupabaseAdmin();
  const { error: uploadErr } = await supabase.storage
    .from(bucket)
    .upload(filename, rawBuffer, {
      contentType: detected.mime,
      upsert: false,
      cacheControl: "3600",
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: "Failed to upload QR image to storage." },
      { status: 500 }
    );
  }

  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(filename);
  const publicUrl = pub.publicUrl;

  await supabase.from("store_settings").upsert(
    {
      id: 1,
      upi_qr_image_url: publicUrl,
      updated_by: auth.admin.user_id,
    },
    { onConflict: "id" }
  );

  return NextResponse.json({ ok: true, qrImageUrl: publicUrl });
}
