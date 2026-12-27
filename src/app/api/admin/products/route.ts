import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UpdateProductSchema = z.object({
  id: z.string().trim().min(2).max(80),
  price_inr: z.number().int().min(1).max(100000).optional(),
  title: z.string().trim().min(2).max(100).optional(),
  checkout_title: z.string().trim().min(2).max(140).optional(),
  metadata: z.string().trim().min(2).max(140).optional(),
  active: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500 }
    );
  }

  return NextResponse.json({ products: data ?? [] });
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

  const parsed = UpdateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid product fields." },
      { status: 400 }
    );
  }

  const { id, ...fields } = parsed.data;
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("products")
    .update({ ...fields, updated_by: auth.admin.user_id })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, product: data });
}
