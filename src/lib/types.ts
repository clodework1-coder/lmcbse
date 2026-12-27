export type AdminRole = "super_admin" | "verifier";

export type OrderStatus =
  | "pending_verification"
  | "verified"
  | "rejected";

export type DeliveryStatus = "not_sent" | "sending" | "sent" | "failed";

export interface AdminUserProfile {
  user_id: string;
  email: string;
  display_name: string;
  role: AdminRole;
  active: boolean;
  created_at: string;
}

/**
 * Safe order shape returned by /api/admin/orders.
 * For role === 'verifier', customer_email, resend_email_id, last_delivery_error,
 * and download token metadata are strictly OMITTED on the server.
 */
export interface AdminOrderView {
  id: string;
  order_code: string;
  product_id: string;
  product_title: string;
  customer_name: string;
  customer_email?: string;
  utr: string;
  amount_inr: number;
  status: OrderStatus;
  delivery_status: DeliveryStatus;
  admin_note: string | null;
  verified_at: string | null;
  verified_by: string | null;
  verified_by_name: string | null;
  verified_by_role: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
  rejected_by_name: string | null;
  rejected_by_role: string | null;
  processing_seconds: number | null;
  delivered_at: string | null;
  delivery_attempts: number;
  last_delivery_error?: string | null;
  resend_email_id?: string | null;
  download_token_expires_at?: string | null;
  download_count?: number;
  last_downloaded_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderEventRecord {
  id: number;
  order_id: string;
  event_type: string;
  actor_user_id: string | null;
  actor_name: string | null;
  actor_role: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface StoreSettings {
  verification_eta: string;
  live_payments_enabled: boolean;
  upi_id: string;
  upi_recipient_name: string;
  upi_qr_image_url: string;
  updated_at?: string;
}

export interface PublicCheckoutConfig {
  livePaymentsEnabled: boolean;
  envApproved: boolean;
  dbEnabled: boolean;
  upiId: string;
  upiRecipientName: string;
  upiQrImageUrl: string;
  verificationEta: string;
  verificationNotice: string;
}

export interface AdminStats {
  totalOrders: number;
  pendingPayments: number;
  delayed15Count: number;
  overdue30Count: number;
  verifiedPayments: number;
  /** Strictly omitted for verifiers */
  totalVerifiedRevenue?: number;
  deliveredPdfs: number;
  rejectedOrders: number;
  avgProcessingSeconds: number | null;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  title: string;
  checkout_title: string;
  subtitle: string;
  metadata: string;
  chapters: number;
  pages: number;
  language: string;
  payment_type: string;
  description: string;
  highlights: string[];
  price_inr: number;
  storage_path: string;
  download_filename: string;
  active: boolean;
  updated_at?: string;
}
