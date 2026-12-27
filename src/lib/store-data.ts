import { STORE_CONFIG } from "@/config/store";
import { ACTIVE_PRODUCTS, type Product } from "@/data/products";
import {
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import type { PublicCheckoutConfig, StoreSettings } from "@/lib/types";

export function isServerPaymentsApproved(): boolean {
  return (
    process.env.UPI_PAYMENTS_APPROVED?.trim().toLowerCase() === "true" &&
    STORE_CONFIG.publicPaymentsEnabledFlag
  );
}

export async function getStoreSettingsServer(): Promise<StoreSettings> {
  const defaults: StoreSettings = {
    verification_eta: STORE_CONFIG.defaultVerificationEta,
    live_payments_enabled: false,
    upi_id: STORE_CONFIG.upiId,
    upi_recipient_name: STORE_CONFIG.upiRecipientName,
    upi_qr_image_url: STORE_CONFIG.upiQrImageUrl,
  };

  if (!isSupabaseAdminConfigured()) return defaults;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("store_settings")
      .select(
        "verification_eta, live_payments_enabled, upi_id, upi_recipient_name, upi_qr_image_url, updated_at"
      )
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return defaults;

    return {
      verification_eta:
        data.verification_eta || STORE_CONFIG.defaultVerificationEta,
      live_payments_enabled: Boolean(data.live_payments_enabled),
      upi_id: (data.upi_id || "").trim() || STORE_CONFIG.upiId,
      upi_recipient_name:
        (data.upi_recipient_name || "").trim() || STORE_CONFIG.upiRecipientName,
      upi_qr_image_url:
        (data.upi_qr_image_url || "").trim() || STORE_CONFIG.upiQrImageUrl,
      updated_at: data.updated_at,
    };
  } catch {
    return defaults;
  }
}

export async function getPublicCheckoutConfig(): Promise<PublicCheckoutConfig> {
  const settings = await getStoreSettingsServer();
  const envApproved = isServerPaymentsApproved();
  const dbEnabled = settings.live_payments_enabled;
  const hasQrAndUpi = Boolean(settings.upi_id && settings.upi_qr_image_url);

  return {
    livePaymentsEnabled: envApproved && dbEnabled && hasQrAndUpi,
    envApproved,
    dbEnabled,
    upiId: settings.upi_id,
    upiRecipientName: settings.upi_recipient_name || STORE_CONFIG.brandName,
    upiQrImageUrl: settings.upi_qr_image_url,
    verificationEta: settings.verification_eta,
    verificationNotice: STORE_CONFIG.verificationNotice,
  };
}

/**
 * Loads active products from Supabase (for live Super Admin price updates),
 * falling back cleanly to static product catalog before Supabase is wired up.
 */
export async function getActiveProductsServer(): Promise<Product[]> {
  if (!isSupabaseAdminConfigured()) return ACTIVE_PRODUCTS;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error || !data || data.length === 0) return ACTIVE_PRODUCTS;

    const merged: Product[] = [];
    for (const row of data) {
      if (!row.active) continue;
      const base = ACTIVE_PRODUCTS.find((p) => p.id === row.id);
      if (!base) continue;
      merged.push({
        ...base,
        title: row.title || base.title,
        checkoutTitle: row.checkout_title || base.checkoutTitle,
        subtitle: row.subtitle || base.subtitle,
        metadata: row.metadata || base.metadata,
        chapters: Number(row.chapters) || base.chapters,
        pages: Number(row.pages) || base.pages,
        language: row.language || base.language,
        paymentType: row.payment_type || base.paymentType,
        description: row.description || base.description,
        highlights: Array.isArray(row.highlights)
          ? row.highlights.map(String)
          : base.highlights,
        priceInr: Number(row.price_inr) || base.priceInr,
        storagePath: row.storage_path || base.storagePath,
        downloadFilename: row.download_filename || base.downloadFilename,
        active: Boolean(row.active),
      });
    }
    return merged.length > 0 ? merged : ACTIVE_PRODUCTS;
  } catch {
    return ACTIVE_PRODUCTS;
  }
}

export async function getServerProductById(
  productId: string
): Promise<Product | null> {
  const products = await getActiveProductsServer();
  return products.find((p) => p.id === productId) ?? null;
}
