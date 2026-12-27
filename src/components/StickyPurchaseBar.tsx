"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { formatInr, type Product } from "@/data/products";

interface StickyPurchaseBarProps {
  visible: boolean;
  product: Product;
  onBuyNow: (product: Product) => void;
  paymentsEnabled?: boolean;
}

export function StickyPurchaseBar({
  visible,
  product,
  onBuyNow,
  paymentsEnabled = false,
}: StickyPurchaseBarProps) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ y: "110%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "110%", opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#192822]/[0.08] bg-white/95 backdrop-blur-md shadow-[0_-10px_28px_-14px_rgba(25,40,34,0.18)]"
          style={{
            paddingBottom: "max(10px, env(safe-area-inset-bottom))",
          }}
        >
          <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 pt-2.5 md:px-6">
            <div className="flex items-baseline gap-2">
              <span className="text-[20px] font-bold tracking-[-0.03em] text-[#192822] tabular-nums">
                {formatInr(product.priceInr)}
              </span>
              <span className="hidden sm:inline text-[12.5px] font-medium text-[#78988E]">
                {product.title} • {product.format}
              </span>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onBuyNow(product)}
              className="flex h-[44px] min-w-[148px] cursor-pointer items-center justify-center gap-1.5 rounded-[13px] bg-[#29483F] px-6 text-[14.5px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(41,72,63,0.48)] transition-colors hover:bg-[#203932]"
            >
              <span>Buy Now</span>
              <ArrowUpRight className="h-[16px] w-[16px]" strokeWidth={2.2} />
            </motion.button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
