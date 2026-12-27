"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Eye, X } from "lucide-react";
import { formatInr, type Product } from "@/data/products";
import { BookMockup3D } from "./BookMockup3D";

interface QuickBagDrawerProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onBuyNow: (product: Product) => void;
  onPreview: (product: Product) => void;
  paymentsEnabled?: boolean;
}

/**
 * Compact quick-buy sheet opened from the header shopping bag icon.
 * Keeps checkout direct (no cart page, no registration, no extra steps).
 */
export function QuickBagDrawer({
  open,
  products,
  onClose,
  onBuyNow,
  onPreview,
  paymentsEnabled = false,
}: QuickBagDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-start md:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Revision Packs quick access"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#192822]/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full md:m-4 md:w-[390px] overflow-hidden rounded-t-[26px] md:rounded-[24px] bg-[#F8F9F6] shadow-[0_20px_48px_-14px_rgba(25,40,34,0.28)]"
            style={{
              paddingBottom: "max(16px, env(safe-area-inset-bottom))",
            }}
          >
            <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#192822]/15" />
            </div>

            <div className="flex items-center justify-between px-5 pb-3 pt-2.5 md:pt-4 border-b border-[#192822]/[0.06]">
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[#192822]">
                Revision Packs
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#192822] shadow-sm transition-colors hover:bg-[#ECEFEA]"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div className="max-h-[65dvh] space-y-3 overflow-y-auto px-4 pt-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="rounded-[18px] bg-white p-3.5 shadow-[0_6px_20px_-10px_rgba(25,40,34,0.12)] ring-1 ring-[#192822]/[0.05]"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex h-[96px] w-[78px] shrink-0 items-center justify-center rounded-[12px]"
                      style={{ background: product.showcaseBg }}
                    >
                      <BookMockup3D
                        product={product}
                        variant="mini"
                        interactive={false}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="inline-flex rounded-full bg-[#EBF1EC] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-[#29483F]">
                        {product.format}
                      </span>
                      <p className="mt-1 truncate text-[15.5px] font-bold tracking-[-0.02em] text-[#192822]">
                        {product.title}
                      </p>
                      <p className="text-[11.5px] font-medium text-[#78988E]">
                        {product.subtitle}
                      </p>
                      <p className="mt-1.5 text-[17px] font-bold tracking-[-0.02em] text-[#192822] tabular-nums">
                        {formatInr(product.priceInr)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPreview(product);
                      }}
                      className="flex h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-[#192822]/[0.1] bg-[#F8F9F6] px-3.5 text-[12.5px] font-semibold text-[#192822] transition-colors hover:bg-[#ECEFEA]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onBuyNow(product);
                      }}
                      className="flex h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-[#29483F] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#203932]"
                    >
                      <span>Buy Now</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
