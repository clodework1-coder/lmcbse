import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi(["super_admin", "verifier"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data: events, error } = await supabase
    .from("order_events")
    .select("id, order_id, event_type, actor_user_id, actor_name, actor_role, details, created_at")
    .eq("order_id", id)
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) {
    return NextResponse.json({ error: "Unable to load events." }, { status: 500 });
  }

  // Strip internal Resend/error details for verifiers
  const sanitized = (events ?? []).map((ev) => ({
    ...ev,
    details:
      auth.admin.role === "super_admin"
        ? ev.details
        : {
            processing_seconds:
              (ev.details as Record<string, unknown> | null)
                ?.processing_seconds ?? null,
          },
  }));

  return NextResponse.json({ events: sanitized });
}
