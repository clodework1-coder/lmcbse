"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { Product } from "@/data/products";

interface BookMockup3DProps {
  product: Product;
  variant?: "featured" | "grid" | "hero" | "mini";
  priority?: boolean;
  interactive?: boolean;
}

/**
 * Photorealistic CSS 3D hardcover book wrapping the exact extracted PDF cover page.
 * Preserves original typography, colours, and branding with zero alteration.
 */
export function BookMockup3D({
  product,
  variant = "featured",
  priority = false,
  interactive = true,
}: BookMockup3DProps) {
  const dimensions = {
    featured: {
      width: "w-[118px] sm:w-[132px] md:w-[196px] lg:w-[214px]",
      thickness: 18,
      radius: "rounded-r-[6px] rounded-l-[3px]",
    },
    grid: {
      width: "w-[112px] sm:w-[126px] md:w-[152px]",
      thickness: 14,
      radius: "rounded-r-[5px] rounded-l-[2px]",
    },
    hero: {
      width: "w-[60px] sm:w-[68px] md:w-[118px] lg:w-[128px]",
      thickness: 10,
      radius: "rounded-r-[4px] rounded-l-[2px]",
    },
    mini: {
      width: "w-[52px]",
      thickness: 7,
      radius: "rounded-r-[3px] rounded-l-[2px]",
    },
  }[variant];

  const restRotate =
    variant === "hero"
      ? { rotateY: -22, rotateX: 3, rotateZ: 0 }
      : variant === "mini"
      ? { rotateY: -16, rotateX: 3, rotateZ: 0 }
      : { rotateY: -18, rotateX: 3, rotateZ: 0 };

  const hoverRotate =
    variant === "hero"
      ? { rotateY: -12, rotateX: 1.5, rotateZ: 0, y: -3 }
      : { rotateY: -8, rotateX: 1.5, rotateZ: 0, y: -4, scale: 1.025 };

  const depth = dimensions.thickness;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ perspective: variant === "hero" ? "820px" : "1200px" }}
    >
      {/* Broad diffused directional studio shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[50%] ${
          variant === "hero"
            ? "-bottom-1.5 h-3 w-[92%] bg-[#192822]/30 blur-[7px]"
            : variant === "mini"
            ? "-bottom-1.5 h-2 w-[90%] bg-[#192822]/22 blur-[5px]"
            : "-bottom-2 md:-bottom-3.5 h-4 md:h-6 w-[88%] bg-[#192822]/18 blur-[10px] md:blur-[14px]"
        }`}
        style={{ transform: "translateX(-46%)" }}
      />

      {/* Tight ambient occlusion contact shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[50%] ${
          variant === "hero"
            ? "-bottom-0.5 h-1.5 w-[82%] bg-[#0E1E19]/40 blur-[3px]"
            : variant === "mini"
            ? "-bottom-0.5 h-1.5 w-[80%] bg-[#0E1E19]/28 blur-[3px]"
            : "-bottom-1 md:-bottom-1.5 h-2 md:h-3 w-[78%] bg-[#0E1E19]/26 blur-[5px]"
        }`}
        style={{ transform: "translateX(-47%)" }}
      />

      <motion.div
        initial={restRotate}
        whileHover={interactive ? hoverRotate : undefined}
        transition={{ type: "spring", stiffness: 210, damping: 22, mass: 0.9 }}
        className={`relative aspect-[460/740] ${dimensions.width}`}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Right-side stacked paper pages block */}
        <div
          aria-hidden="true"
          className="book-page-edges absolute inset-y-[3px] right-0 origin-right border-y border-[#D9D2C4]/70"
          style={{
            width: `${depth}px`,
            transform: `translateZ(-${depth / 2}px) rotateY(90deg)`,
            boxShadow: "inset 0 0 6px rgba(25,40,34,0.12)",
          }}
        />

        {/* Back hardcover board (adds clean shadow edge on deep tilts) */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${dimensions.radius}`}
          style={{
            backgroundColor: product.spineDarkColor,
            transform: `translateZ(-${depth}px)`,
          }}
        />

        {/* Left rounded cloth-bound spine */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 origin-left"
          style={{
            width: `${depth}px`,
            transform: `rotateY(-90deg) translateZ(0px)`,
            background: `linear-gradient(to right, ${product.spineDarkColor} 0%, ${product.spineColor} 45%, #0D3561 72%, ${product.spineDarkColor} 100%)`,
          }}
        />

        {/* Bottom subtle cream page edge */}
        <div
          aria-hidden="true"
          className="book-page-edges-horizontal absolute inset-x-[3px] bottom-0 origin-bottom border-x border-[#D5CEC0]/60"
          style={{
            height: `${depth}px`,
            transform: `translateZ(-${depth / 2}px) rotateX(-90deg)`,
          }}
        />

        {/* Front cover displaying the EXACT extracted PDF page 1 */}
        <div
          className={`relative h-full w-full overflow-hidden ${dimensions.radius} shadow-[0_14px_30px_-8px_rgba(4,24,48,0.34),0_2px_6px_rgba(4,24,48,0.2)]`}
          style={{
            backgroundColor: product.spineColor,
            backfaceVisibility: "hidden",
          }}
        >
          <Image
            src={product.coverImage}
            alt={product.coverAlt}
            fill
            unoptimized
            priority={priority}
            sizes={
              variant === "featured"
                ? "(max-width: 768px) 160px, 240px"
                : variant === "grid"
                ? "(max-width: 768px) 130px, 160px"
                : variant === "hero"
                ? "(max-width: 768px) 80px, 140px"
                : "60px"
            }
            className="object-cover object-center"
            draggable={false}
          />

          {/* Subtle curved spine hinge groove + specular edge highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[10%]"
            style={{
              background:
                "linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.16) 28%, rgba(0,0,0,0.14) 50%, rgba(255,255,255,0.03) 76%, transparent 100%)",
            }}
          />

          {/* Soft satin studio lighting sheen across top-left corner */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 34%, transparent 56%, rgba(0,0,0,0.14) 100%)",
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}
