import { STORE_CONFIG } from "@/config/store";

export type PolicyKey = "privacy" | "refund" | "contact";

export interface PolicyContent {
  key: PolicyKey;
  title: string;
  href: string;
  sections: { heading: string; body: string }[];
}

export const POLICIES: Record<PolicyKey, PolicyContent> = {
  privacy: {
    key: "privacy",
    title: "Privacy Policy",
    href: "/privacy",
    sections: [
      {
        heading: "Information Collected",
        body: "When you submit a manual UPI payment verification request, we collect your name, email address, and UPI transaction reference (UTR) solely to verify your payment and email your purchased PDF. We never ask for or store OTPs, UPI PINs, or bank credentials.",
      },
      {
        heading: "How We Use Your Data",
        body: "Order records are stored privately in an encrypted database with strict access controls. Your details are used only for manual payment verification, PDF delivery, and order support. We do not sell or share your personal data with third parties.",
      },
      {
        heading: "Analytics & Meta Pixel",
        body: "If enabled, anonymous storefront events (such as page views and preview views) may be measured with Meta Pixel to improve Instagram advertising relevance.",
      },
      {
        heading: "Questions",
        body: `For privacy requests or data removal, email ${STORE_CONFIG.supportEmail}.`,
      },
    ],
  },
  refund: {
    key: "refund",
    title: "Refund Policy",
    href: "/refund-policy",
    sections: [
      {
        heading: "Digital Products",
        body: "All LastMinuteCBSE study packs are digital PDF downloads delivered by email after payment verification. Because digital files cannot be returned once delivered, verified and delivered orders are generally non-refundable.",
      },
      {
        heading: "Preview Before Buying",
        body: "Sample preview pages (cover, chapter index, and a full revision sheet) are available on every product card so you can inspect the exact format and quality before paying.",
      },
      {
        heading: "Duplicate Transfers or Delivery Issues",
        body: `If you transferred the amount twice or did not receive your PDF after verification, email ${STORE_CONFIG.supportEmail} with your Order ID and UTR so we can promptly resend your file or resolve a duplicate transfer.`,
      },
    ],
  },
  contact: {
    key: "contact",
    title: "Contact",
    href: "/contact",
    sections: [
      {
        heading: "Email Support",
        body: `Reach us at ${STORE_CONFIG.supportEmail} for payment verification queries, download help, or order issues. Please include your Order ID and UTR for faster resolution.`,
      },
      {
        heading: "Instagram",
        body: `Follow or message ${STORE_CONFIG.instagramHandle} on Instagram for updates on upcoming Class 12 revision packs.`,
      },
      {
        heading: "Disclaimer",
        body: STORE_CONFIG.disclaimer,
      },
    ],
  },
};
