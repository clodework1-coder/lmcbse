import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateStaffSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  displayName: z
    .string()
    .trim()
    .min(2, "Enter a display name.")
    .max(60),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters long.")
    .max(128),
  role: z.enum(["verifier", "super_admin"]).default("verifier"),
});

const UpdateStaffSchema = z.object({
  userId: z.string().uuid(),
  active: z.boolean().optional(),
  role: z.enum(["verifier", "super_admin"]).optional(),
  displayName: z.string().trim().min(2).max(60).optional(),
});

export async function GET() {
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id, email, display_name, role, active, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: "Unable to load staff accounts." },
      { status: 500 }
    );
  }

  return NextResponse.json({ staff: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi(["super_admin"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid staff details." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  const { data: createdAuth, error: authErr } =
    await supabase.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { display_name: parsed.data.displayName },
    });

  if (authErr || !createdAuth?.user) {
    return NextResponse.json(
      {
        error:
          authErr?.message ||
          "Could not create Supabase Auth account for this staff member.",
      },
      { status: 400 }
    );
  }

  const { data: profile, error: profErr } = await supabase
    .from("admin_users")
    .insert({
      user_id: createdAuth.user.id,
      email: parsed.data.email,
      display_name: parsed.data.displayName,
      role: parsed.data.role,
      active: true,
      created_by: auth.admin.user_id,
    })
    .select("user_id, email, display_name, role, active, created_at")
    .single();

  if (profErr || !profile) {
    // Clean up orphaned Auth user on failure
    await supabase.auth.admin.deleteUser(createdAuth.user.id).catch(() => {});
    return NextResponse.json(
      { error: "Failed to save staff role profile." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, staff: profile }, { status: 201 });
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

  const parsed = UpdateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update fields." },
      { status: 400 }
    );
  }

  // Prevent Super Admin from locking themselves out
  if (
    parsed.data.userId === auth.admin.user_id &&
    (parsed.data.active === false || parsed.data.role === "verifier")
  ) {
    return NextResponse.json(
      { error: "You cannot deactivate or demote your own Super Admin account." },
      { status: 400 }
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (typeof parsed.data.active === "boolean") {
    updateFields.active = parsed.data.active;
  }
  if (parsed.data.role) updateFields.role = parsed.data.role;
  if (parsed.data.displayName) {
    updateFields.display_name = parsed.data.displayName;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("admin_users")
    .update(updateFields)
    .eq("user_id", parsed.data.userId)
    .select("user_id, email, display_name, role, active, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to update staff account." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, staff: data });
}
