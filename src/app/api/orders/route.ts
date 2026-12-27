import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import {
  getPublicCheckoutConfig,
  getServerProductById,
} from "@/lib/store-data";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  generateOrderCode,
  getClientIp,
  hashIdentifier,
  normalizeUtr,
  sanitizeHeaderText,
} from "@/lib/order-helpers";
import { sendAdminNewOrderNotification } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OrderSubmitSchema = z.object({
  productId: z.string().trim().min(2).max(80),
  customerName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(80, "Name must be 80 characters or fewer."),
  customerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(160),
  utr: z
    .string()
    .trim()
    .min(8, "Please enter your valid UPI Transaction ID / UTR.")
    .max(32),
  // Honeypot spam trap (must remain empty)
  website: z.string().max(0, "Spam detected.").optional().default(""),
  // Form load timestamp to catch instant automated bot posts
  formStartedAt: z.number().optional(),
});

export async function POST(req: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Checkout is currently unavailable. Please try again shortly." },
      { status: 503 }
    );
  }

  // Gate: fail closed unless payments are enabled from admin settings & server gate
  const checkoutConfig = await getPublicCheckoutConfig();
  if (!checkoutConfig.livePaymentsEnabled) {
    return NextResponse.json(
      { error: "Orders are not open yet. Please check back shortly." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = OrderSubmitSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message || "Please check the form fields." },
      { status: 400 }
    );
  }

  const { productId, customerEmail, formStartedAt } = parsed.data;
  const customerName = sanitizeHeaderText(parsed.data.customerName);
  const utr = normalizeUtr(parsed.data.utr);

  if (!/^[A-Z0-9]{10,26}$/.test(utr)) {
    return NextResponse.json(
      {
        error:
          "Please enter a valid UPI Transaction ID / UTR (10–26 letters or digits, usually a 12-digit number).",
      },
      { status: 400 }
    );
  }

  if (typeof formStartedAt === "number") {
    const elapsedMs = Date.now() - formStartedAt;
    if (elapsedMs >= 0 && elapsedMs < 1500) {
      return NextResponse.json(
        { error: "Please wait a moment before submitting your order." },
        { status: 400 }
      );
    }
  }

  // Rate limiting (IP & email)
  const ip = getClientIp(req);
  const ipHash = hashIdentifier(ip);
  const emailHash = hashIdentifier(customerEmail);

  const [ipAllowed, emailAllowed] = await Promise.all([
    checkRateLimit({
      key: `order:ip:${ipHash}`,
      windowSeconds: 15 * 60,
      maxRequests: 5,
    }),
    checkRateLimit({
      key: `order:email:${emailHash}`,
      windowSeconds: 15 * 60,
      maxRequests: 3,
    }),
  ]);

  if (!ipAllowed || !emailAllowed) {
    return NextResponse.json(
      {
        error:
          "Too many payment submissions. Please wait 15 minutes before trying again.",
      },
      { status: 429 }
    );
  }

  // Strict server-side price validation (NEVER trust client amount)
  const product = await getServerProductById(productId);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const supabase = getSupabaseAdmin();

  // Explicit duplicate UTR check before insert for fast friendly message
  const { data: existingUtr } = await supabase
    .from("orders")
    .select("id")
    .eq("utr", utr)
    .maybeSingle();

  if (existingUtr) {
    return NextResponse.json(
      {
        error:
          "This UPI Transaction ID / UTR has already been submitted. If you already submitted your payment, please wait for verification.",
      },
      { status: 409 }
    );
  }

  const userAgent = (req.headers.get("user-agent") || "").slice(0, 300);
  let inserted: { id: string; order_code: string; created_at: string } | null =
    null;

  // Retry up to 3 times if random order_code happens to collide
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const orderCode = generateOrderCode(2027);
    const { data, error } = await supabase
      .from("orders")
      .insert({
        order_code: orderCode,
        product_id: product.id,
        product_title: product.checkoutTitle,
        customer_name: customerName,
        customer_email: customerEmail,
        utr,
        amount_inr: product.priceInr,
        status: "pending_verification",
        delivery_status: "not_sent",
        client_ip_hash: ipHash,
        user_agent: userAgent,
      })
      .select("id, order_code, created_at")
      .single();

    if (!error && data) {
      inserted = data;
      break;
    }

    if (error?.code === "23505") {
      // Unique constraint violation: check if UTR duplicate
      if (String(error.message || "").toLowerCase().includes("utr")) {
        return NextResponse.json(
          {
            error:
              "This UPI Transaction ID / UTR has already been submitted. Please check your order confirmation or contact support.",
          },
          { status: 409 }
        );
      }
      continue;
    }

    return NextResponse.json(
      { error: "Unable to save your order right now. Please try again." },
      { status: 500 }
    );
  }

  if (!inserted) {
    return NextResponse.json(
      { error: "Unable to generate a unique Order ID. Please try again." },
      { status: 500 }
    );
  }

  // Record audit trail
  await supabase.from("order_events").insert({
    order_id: inserted.id,
    event_type: "order_submitted",
    actor_name: customerName,
    actor_role: "customer",
    details: {
      product_id: product.id,
      amount_inr: product.priceInr,
      utr_last4: utr.slice(-4),
    },
  });

  // Notify admin (non-blocking — never fail customer order if email hiccups)
  sendAdminNewOrderNotification({
    orderCode: inserted.order_code,
    productTitle: product.checkoutTitle,
    customerName,
    customerEmail,
    utr,
    amountInr: product.priceInr,
    createdAtIso: inserted.created_at,
  }).catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      orderCode: inserted.order_code,
      productTitle: product.checkoutTitle,
      amountInr: product.priceInr,
      status: "pending_verification",
      createdAt: inserted.created_at,
    },
    { status: 201 }
  );
}
