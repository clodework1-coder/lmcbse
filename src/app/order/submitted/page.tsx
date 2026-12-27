import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OrderSubmittedClient } from "@/components/OrderSubmittedClient";
import { getActiveProductsServer } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payment Details Submitted",
  description: "Your payment details are pending manual verification.",
  robots: { index: false, follow: false },
};

export default async function OrderSubmittedPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const { product: productId } = await searchParams;
  const products = await getActiveProductsServer();
  const product =
    (productId ? products.find((p) => p.id === productId) : products[0]) ??
    products[0];

  return (
    <div className="min-h-dvh bg-[#F8F9F6] text-[#192822] flex flex-col">
      <Header itemCount={0} />
      <main className="mx-auto w-full max-w-[490px] flex-1 px-4 pt-8 md:px-6 md:pt-14">
        <Suspense
          fallback={
            <div className="rounded-[24px] bg-white p-8 text-center text-[13.5px] text-[#78988E]">
              Loading order confirmation…
            </div>
          }
        >
          <OrderSubmittedClient
            fallbackAmountInr={product?.priceInr ?? 49}
            fallbackTitle={product?.checkoutTitle ?? "Business Studies Revision Pack 2027"}
          />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
