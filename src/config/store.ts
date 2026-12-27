export const STORE_CONFIG = {
  brandName: "LastMinuteCBSE",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://lastminutecbse.in",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@lastminutecbse.in",
  instagramHandle:
    process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE?.trim() || "@lastminutecbse",
  instagramUrl:
    "https://instagram.com/" +
    (process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE?.trim().replace(/^@/, "") ||
      "lastminutecbse"),
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || "",
  copyrightYear: 2027,
  disclaimer:
    "For personal educational use only. Independent study material, not affiliated with CBSE.",

  // 24/7 payment verification notice (exact approved copy)
  verificationNotice:
    "Your payment will be manually verified, usually within 15–30 minutes. Once approved, your PDF will be delivered to your email automatically.",
  defaultVerificationEta: "15–30 minutes",

  // Configurable Manual UPI Payment fallback defaults (editable by Super Admin in /admin)
  upiId: process.env.NEXT_PUBLIC_UPI_ID?.trim() || "9138123454@fam",
  upiRecipientName:
    process.env.NEXT_PUBLIC_UPI_RECIPIENT_NAME?.trim() || "Bhargav Bhargav",
  upiQrImageUrl:
    process.env.NEXT_PUBLIC_UPI_QR_IMAGE_URL?.trim() || "/images/upi-qr.png",

  /**
   * Master environment gate: set BOTH NEXT_PUBLIC_PAYMENTS_ENABLED=true AND
   * UPI_PAYMENTS_APPROVED=true (server-only) ONLY after confirming your QR is
   * approved for business collections, AND toggle live_payments_enabled ON in /admin.
   */
  publicPaymentsEnabledFlag:
    process.env.NEXT_PUBLIC_PAYMENTS_ENABLED?.trim().toLowerCase() === "true",
} as const;
