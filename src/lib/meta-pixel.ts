"use client";

import type { Product } from "@/data/products";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

function callFbq(...args: unknown[]) {
  if (typeof window === "undefined") return;
  if (typeof window.fbq !== "function") return;
  window.fbq(...args);
}

export function trackViewContent(product: Product) {
  callFbq("track", "ViewContent", {
    content_ids: [product.id],
    content_name: `${product.title} (${product.subtitle})`,
    content_type: "product",
    value: product.priceInr,
    currency: "INR",
  });
}

export function trackInitiateCheckout(product: Product) {
  callFbq("track", "InitiateCheckout", {
    content_ids: [product.id],
    content_name: `${product.title} (${product.subtitle})`,
    content_type: "product",
    num_items: 1,
    value: product.priceInr,
    currency: "INR",
  });
}

export function trackVerifiedPurchase(params: {
  paymentId: string;
  productId: string;
  productTitle: string;
  valueInr: number;
}) {
  if (typeof window === "undefined") return;
  const dedupeKey = `lmc_pixel_purchase_${params.paymentId}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey) === "1") return;
    window.sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // sessionStorage unavailable (private browsing edge cases)
  }

  callFbq(
    "track",
    "Purchase",
    {
      content_ids: [params.productId],
      content_name: params.productTitle,
      content_type: "product",
      num_items: 1,
      value: params.valueInr,
      currency: "INR",
    },
    { eventID: params.paymentId }
  );
}
