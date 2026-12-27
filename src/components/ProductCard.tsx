"use client";

import type { RefObject } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Eye } from "lucide-react";
import { formatInr, type Product } from "@/data/products";
import { BookMockup3D } from "./BookMockup3D";

interface ProductCardProps {
  product: Product;
  mode: "featured" | "grid";
  buyButtonRef?: RefObject<HTMLButtonElement | null>;
  onBuyNow: (product: Product) => void;
  onPreview: (product: Product) => void;
  priority?: boolean;
  paymentsEnabled?: boolean;
}

export function ProductCard({
  product,
  mode,
  buyButtonRef,
  onBuyNow,
  onPreview,
  priority = false,
  paymentsEnabled = false,
}: ProductCardProps) {
  const isFeatured = mode === "featured";

  return (
    <motion.article
      initial={{ opacity: 1, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className={`group overflow-hidden rounded-[22px] md:rounded-[24px] bg-white shadow-[0_14px_38px_-18px_rgba(25,40,34,0.16)] ring-1 ring-[#192822]/[0.05] ${
        isFeatured ? "md:grid md:grid-cols-[1.06fr_1fr]" : "flex flex-col"
      }`}
    >
      {/* Soft Pastel 3D Book Showcase Area */}
      <div
        className={`relative flex items-center justify-center overflow-hidden ${
          isFeatured
            ? "px-6 pt-5 pb-7 sm:pt-6 sm:pb-8 md:min-h-[382px] lg:min-h-[404px] md:px-10 md:py-10"
            : "px-4 pt-5 pb-6 md:px-6 md:py-8"
        }`}
        style={{ background: product.showcaseBg }}
      >
        {/* Subtle studio radial spotlight behind mockup */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 38%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 64%)",
          }}
        />

        {/* Small minimal PDF badge */}
        <span className="absolute left-3.5 top-3.5 md:left-4 md:top-4 z-10 inline-flex items-center rounded-full bg-white/88 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#29483F] shadow-[0_2px_8px_rgba(25,40,34,0.06)] backdrop-blur-sm">
          {product.format}
        </span>

        {/* Clickable 3D book preview */}
        <button
          type="button"
          onClick={() => onPreview(product)}
          aria-label={`Preview ${product.title} PDF`}
          className="relative z-10 cursor-pointer rounded-md transition-transform duration-300 group-hover:scale-[1.015] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29483F] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F5F1E8]"
        >
          <BookMockup3D
            product={product}
            variant={isFeatured ? "featured" : "grid"}
            priority={priority}
            interactive
          />
        </button>
      </div>

      {/* Minimal White Product Content Area */}
      <div
        className={`flex flex-1 flex-col justify-center bg-white ${
          isFeatured
            ? "px-4.5 pb-3.5 pt-3.5 sm:px-6 sm:pb-5 sm:pt-5 md:px-10 md:py-8 lg:px-12"
            : "px-3.5 pb-3.5 pt-3.5 md:px-5 md:pb-5 md:pt-4"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              className={`font-bold tracking-[-0.025em] text-[#192822] ${
                isFeatured
                  ? "text-[22px] sm:text-[24px] md:text-[32px] leading-[1.12]"
                  : "text-[16px] md:text-[19px] leading-[1.2]"
              }`}
            >
              {product.title}
            </h3>
            <p
              className={`mt-1 font-medium text-[#52655D] ${
                isFeatured ? "text-[13px] md:text-[14.5px]" : "text-[11.5px] md:text-[13px]"
              }`}
            >
              {product.subtitle}
            </p>
          </div>

          {isFeatured ? (
            <div className="shrink-0 text-right md:hidden">
              <span className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.03em] text-[#192822] tabular-nums leading-none">
                {formatInr(product.priceInr)}
              </span>
              <p className="mt-0.5 text-[10px] font-medium text-[#78988E]">
                {product.paymentType}
              </p>
            </div>
          ) : null}
        </div>

        {/* Metadata line */}
        <p
          className={`mt-2 md:mt-2.5 font-medium text-[#78988E] ${
            isFeatured
              ? "text-[12px] md:text-[13.5px]"
              : "text-[11px] md:text-[12px]"
          }`}
        >
          {product.metadata} • {product.language}
        </p>

        {/* Desktop Featured Price + Grid Price */}
        <div
          className={`${
            isFeatured ? "hidden md:flex md:items-baseline md:gap-2.5 mt-4" : "mt-3"
          }`}
        >
          <span
            className={`font-extrabold tracking-[-0.03em] text-[#192822] tabular-nums ${
              isFeatured ? "text-[34px]" : "text-[19px] md:text-[22px]"
            }`}
          >
            {formatInr(product.priceInr)}
          </span>
          {isFeatured ? (
            <span className="text-[12.5px] font-medium text-[#78988E]">
              {product.paymentType}
            </span>
          ) : null}
        </div>

        {/* Primary Full-width Buy Now Button */}
        <motion.button
          ref={buyButtonRef}
          type="button"
          whileTap={{ scale: 0.985 }}
          onClick={() => onBuyNow(product)}
          className={`mt-3.5 ${
            isFeatured ? "md:mt-5 h-[48px] md:h-[50px] text-[15px] md:text-[15.5px]" : "h-[42px] md:h-[46px] text-[13.5px] md:text-[14.5px]"
          } flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[14px] bg-[#29483F] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(41,72,63,0.48)] transition-colors duration-200 hover:bg-[#203932] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29483F] focus-visible:ring-offset-2`}
        >
          <span>Buy Now</span>
          <ArrowUpRight className="h-[17px] w-[17px]" strokeWidth={2.2} />
        </motion.button>

        {/* Secondary Small Preview PDF Text Button */}
        <button
          type="button"
          onClick={() => onPreview(product)}
          className={`mt-1.5 ${
            isFeatured ? "h-[38px] md:h-[38px] text-[13px] md:text-[13.5px]" : "h-[34px] text-[12px] md:text-[12.5px]"
          } flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[10px] font-medium text-[#29483F]/85 transition-colors duration-200 hover:bg-[#F8F9F6] hover:text-[#192822] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29483F]`}
        >
          <Eye className="h-[14px] w-[14px]" strokeWidth={1.9} />
          <span className="underline decoration-[#78988E]/55 underline-offset-4">
            Preview PDF
          </span>
        </button>

        {/* Compact Scannable Description & Highlights (Featured Card Desktop Right Column) */}
        {isFeatured && product.highlights.length > 0 ? (
          <div className="mt-5 hidden border-t border-[#192822]/[0.07] pt-4 md:block">
            <p className="text-[12.5px] leading-relaxed text-[#52655D]">
              {product.description}
            </p>
            <p className="mt-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#78988E]">
              What&apos;s Included
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {product.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-[12px] font-medium leading-snug text-[#192822]/88"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EBF2ED] text-[#29483F]">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </motion.article>
  );
}
