import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getActiveProductsServer,
  getPublicCheckoutConfig,
} from "@/lib/store-data";
import { CheckoutClient } from "@/components/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Pay via UPI and submit your transaction ID for PDF delivery.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const { product: productId } = await searchParams;
  const [products, config] = await Promise.all([
    getActiveProductsServer(),
    getPublicCheckoutConfig(),
  ]);

  const selected =
    (productId ? products.find((p) => p.id === productId) : products[0]) ??
    null;

  if (!selected) {
    notFound();
  }

  return <CheckoutClient product={selected} config={config} />;
}
