"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import type { PolicyKey } from "@/data/policies";
import type { Product } from "@/data/products";
import { trackInitiateCheckout, trackViewContent } from "@/lib/meta-pixel";
import { Check } from "lucide-react";
import { Header } from "./Header";
import { HeroBanner } from "./HeroBanner";
import { ProductCard } from "./ProductCard";
import { PdfPreviewModal } from "./PdfPreviewModal";
import { StickyPurchaseBar } from "./StickyPurchaseBar";
import { QuickBagDrawer } from "./QuickBagDrawer";
import { PolicyModal } from "./PolicyModal";
import { Footer } from "./Footer";

interface StorefrontClientProps {
  products: Product[];
  paymentsEnabled?: boolean;
}

export function StorefrontClient({
  products,
  paymentsEnabled = false,
}: StorefrontClientProps) {
  const router = useRouter();
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [policyKey, setPolicyKey] = useState<PolicyKey | null>(null);
  const [primaryBuyOutOfView, setPrimaryBuyOutOfView] = useState(false);

  const primaryBuyRef = useRef<HTMLButtonElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);

  const featuredProduct = products[0];
  const isSingleProduct = products.length === 1;

  // Fire Meta Pixel ViewContent once on storefront load when Pixel ID is configured
  useEffect(() => {
    if (featuredProduct) {
      trackViewContent(featuredProduct);
    }
  }, [featuredProduct]);

  // Show sticky purchase bar only when the original Buy Now button scrolls out of view
  useEffect(() => {
    const el = primaryBuyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setPrimaryBuyOutOfView(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePreview = useCallback((product: Product) => {
    trackViewContent(product);
    setPreviewProduct(product);
  }, []);

  const handleBuyNow = useCallback(
    (product: Product) => {
      trackInitiateCheckout(product);
      setPreviewProduct(null);
      setBagOpen(false);
      router.push(`/checkout?product=${encodeURIComponent(product.id)}`);
    },
    [router]
  );

  const handleFocusProduct = useCallback(() => {
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const showStickyBar =
    Boolean(featuredProduct) &&
    primaryBuyOutOfView &&
    !previewProduct &&
    !bagOpen &&
    !policyKey;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[#F8F9F6] text-[#192822]">
        <Header
          onOpenBag={() => setBagOpen(true)}
          itemCount={products.length}
        />

        <main className="pt-1 md:pt-2">
          <HeroBanner
            featuredProduct={featuredProduct}
            onFocusProduct={handleFocusProduct}
          />

          <section
            ref={catalogRef}
            id="revision-packs"
            aria-labelledby="revision-packs-heading"
            className="mx-auto mt-3.5 md:mt-7 w-full max-w-[1120px] px-4 md:px-6 scroll-mt-20"
          >
            <div className="mb-2.5 md:mb-3.5 flex items-center justify-between">
              <h2
                id="revision-packs-heading"
                className="text-[15px] md:text-[17.5px] font-bold tracking-[-0.02em] text-[#192822]"
              >
                Revision Packs
              </h2>
            </div>

            {isSingleProduct && featuredProduct ? (
              <>
                <ProductCard
                  product={featuredProduct}
                  mode="featured"
                  buyButtonRef={primaryBuyRef}
                  onBuyNow={handleBuyNow}
                  onPreview={handlePreview}
                  priority
                  paymentsEnabled={paymentsEnabled}
                />

                {/* Mobile compact product description & What's Included panel below the card so Buy Now stays above the fold */}
                {featuredProduct.highlights.length > 0 ? (
                  <div className="mt-3.5 rounded-[20px] bg-white px-4 py-4 shadow-[0_10px_28px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05] md:hidden">
                    <p className="text-[13px] leading-relaxed text-[#52655D]">
                      {featuredProduct.description}
                    </p>
                    <div className="mt-3.5 mb-2.5 flex items-center justify-between border-t border-[#192822]/[0.06] pt-3">
                      <h3 className="text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#78988E]">
                        What&apos;s Included
                      </h3>
                      <span className="text-[11px] font-medium text-[#78988E]">
                        Digital PDF • {featuredProduct.language}
                      </span>
                    </div>
                    <ul className="grid grid-cols-1 gap-y-2 sm:grid-cols-2 sm:gap-x-4">
                      {featuredProduct.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2.5 text-[13px] font-medium text-[#192822]/90"
                        >
                          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#EBF2ED] text-[#29483F]">
                            <Check className="h-[11px] w-[11px]" strokeWidth={2.8} />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3.5 border-t border-[#192822]/[0.06] pt-2.5 text-[11.5px] font-medium text-[#78988E]">
                      Format: Digital {featuredProduct.format} • Language: {featuredProduct.language} • {featuredProduct.paymentType}
                    </p>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6">
                {products.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    mode="grid"
                    buyButtonRef={idx === 0 ? primaryBuyRef : undefined}
                    onBuyNow={handleBuyNow}
                    onPreview={handlePreview}
                    priority={idx === 0}
                    paymentsEnabled={paymentsEnabled}
                  />
                ))}
              </div>
            )}
          </section>
        </main>

        <Footer
          onOpenPolicy={(key) => setPolicyKey(key)}
          hasStickyBarPadding={Boolean(featuredProduct)}
        />

        {featuredProduct ? (
          <StickyPurchaseBar
            visible={showStickyBar}
            product={featuredProduct}
            onBuyNow={handleBuyNow}
            paymentsEnabled={paymentsEnabled}
          />
        ) : null}

        <PdfPreviewModal
          product={previewProduct}
          onClose={() => setPreviewProduct(null)}
          onBuyNow={handleBuyNow}
          paymentsEnabled={paymentsEnabled}
        />

        <QuickBagDrawer
          open={bagOpen}
          products={products}
          onClose={() => setBagOpen(false)}
          onBuyNow={handleBuyNow}
          onPreview={handlePreview}
          paymentsEnabled={paymentsEnabled}
        />

        <PolicyModal
          policyKey={policyKey}
          onClose={() => setPolicyKey(null)}
        />
      </div>
    </MotionConfig>
  );
}
