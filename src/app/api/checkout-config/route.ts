import { NextResponse } from "next/server";
import { getPublicCheckoutConfig } from "@/lib/store-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getPublicCheckoutConfig();
  return NextResponse.json(config, {
    headers: { "Cache-Control": "no-store" },
  });
}
