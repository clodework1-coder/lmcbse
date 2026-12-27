"use client";

import { motion } from "framer-motion";
import type { Product } from "@/data/products";
import { BookMockup3D } from "./BookMockup3D";

interface HeroBannerProps {
  featuredProduct?: Product;
  onFocusProduct?: () => void;
}

interface SpineSpec {
  id: string;
  color: string;
  highlight: string;
  shadow: string;
  /** Height % of shelf container */
  heightPct: number;
  /** Width px on desktop (scales fluidly on mobile) */
  widthPct: number;
  bands?: { top: string; height: string; opacity?: number; color?: string }[];
  pageCapHeight: number;
  tiltDeg?: number;
  floatOffset: number;
  floatDuration: number;
  hideOnTiny?: boolean;
}

/**
 * Pastel vertical book spines directly inspired by the uploaded reference image:
 * pastel pink, lavender, soft orange, teal-sage, muted violet, rose, peach, blue & leaning mauve.
 */
const PASTEL_SPINES: SpineSpec[] = [
  {
    id: "lilac-left",
    color: "#C49ECA",
    highlight: "#D9B9DF",
    shadow: "#9871A0",
    heightPct: 74,
    widthPct: 9.2,
    bands: [
      { top: "14%", height: "1.8%", opacity: 0.35, color: "#7C5286" },
      { top: "82%", height: "2.2%", opacity: 0.32, color: "#7C5286" },
    ],
    pageCapHeight: 7,
    floatOffset: -2,
    floatDuration: 5.8,
    hideOnTiny: true,
  },
  {
    id: "blush-peach",
    color: "#E7A1A0",
    highlight: "#F4C2C1",
    shadow: "#BF7576",
    heightPct: 68,
    widthPct: 10.2,
    bands: [
      { top: "24%", height: "6%", opacity: 0.25, color: "#FFFFFF" },
      { top: "74%", height: "3.5%", opacity: 0.26, color: "#AD5C5F" },
    ],
    pageCapHeight: 6,
    floatOffset: -2.5,
    floatDuration: 6.4,
    hideOnTiny: true,
  },
  {
    id: "tangerine-orange",
    color: "#DE8048",
    highlight: "#F2A875",
    shadow: "#AD5724",
    heightPct: 61,
    widthPct: 8.8,
    bands: [
      { top: "18%", height: "2%", opacity: 0.32, color: "#8C3D12" },
      { top: "30%", height: "2%", opacity: 0.24, color: "#FCE3CE" },
      { top: "78%", height: "2.2%", opacity: 0.3, color: "#8C3D12" },
    ],
    pageCapHeight: 6,
    floatOffset: -1.8,
    floatDuration: 5.4,
  },
  {
    id: "sage-teal",
    color: "#6AA4B0",
    highlight: "#94C4CE",
    shadow: "#467A86",
    heightPct: 76,
    widthPct: 9.8,
    bands: [
      { top: "15%", height: "2.2%", opacity: 0.3, color: "#2D5F6A" },
      { top: "24%", height: "7%", opacity: 0.22, color: "#FFFFFF" },
      { top: "80%", height: "2.4%", opacity: 0.28, color: "#2D5F6A" },
    ],
    pageCapHeight: 6,
    floatOffset: -2.2,
    floatDuration: 6.8,
  },
  {
    id: "lavender-tall",
    color: "#8A62AF",
    highlight: "#B08CCE",
    shadow: "#5F3B82",
    heightPct: 88,
    widthPct: 12.2,
    bands: [
      { top: "12%", height: "2%", opacity: 0.36, color: "#4D2B6F" },
      { top: "19%", height: "1.6%", opacity: 0.24, color: "#EFE3FA" },
      { top: "76%", height: "2.5%", opacity: 0.34, color: "#4D2B6F" },
      { top: "82%", height: "1.6%", opacity: 0.22, color: "#EFE3FA" },
    ],
    pageCapHeight: 7,
    floatOffset: -3,
    floatDuration: 6.1,
  },
  {
    id: "rose-pink",
    color: "#E48CAF",
    highlight: "#F3B6CE",
    shadow: "#B55B80",
    heightPct: 80,
    widthPct: 10.6,
    bands: [
      { top: "17%", height: "2%", opacity: 0.3, color: "#9C466B" },
      { top: "28%", height: "5.5%", opacity: 0.28, color: "#FFEAF2" },
      { top: "79%", height: "2%", opacity: 0.3, color: "#9C466B" },
    ],
    pageCapHeight: 6,
    floatOffset: -2.4,
    floatDuration: 5.9,
  },
  {
    id: "apricot-cream",
    color: "#E5B4A3",
    highlight: "#F4D1C4",
    shadow: "#BD8876",
    heightPct: 92,
    widthPct: 12.8,
    bands: [
      { top: "13%", height: "2%", opacity: 0.28, color: "#C66C4F" },
      { top: "22%", height: "1.8%", opacity: 0.24, color: "#FFF3EE" },
      { top: "68%", height: "8%", opacity: 0.26, color: "#DE8A6E" },
      { top: "84%", height: "2%", opacity: 0.28, color: "#B8664B" },
    ],
    pageCapHeight: 7,
    floatOffset: -2.8,
    floatDuration: 6.6,
  },
  {
    id: "periwinkle-blue",
    color: "#6C89DB",
    highlight: "#9AB0F0",
    shadow: "#4861AD",
    heightPct: 65,
    widthPct: 8.6,
    bands: [
      { top: "18%", height: "2.2%", opacity: 0.32, color: "#354B91" },
      { top: "76%", height: "2.2%", opacity: 0.32, color: "#354B91" },
    ],
    pageCapHeight: 6,
    floatOffset: -1.8,
    floatDuration: 5.5,
  },
  {
    id: "sage-green-slim",
    color: "#7DA79D",
    highlight: "#A5C7BF",
    shadow: "#517A70",
    heightPct: 72,
    widthPct: 7.4,
    bands: [
      { top: "22%", height: "2%", opacity: 0.3, color: "#3B6259" },
      { top: "75%", height: "2%", opacity: 0.3, color: "#3B6259" },
    ],
    pageCapHeight: 6,
    floatOffset: -2.1,
    floatDuration: 6.3,
    hideOnTiny: true,
  },
];

export function HeroBanner({ featuredProduct, onFocusProduct }: HeroBannerProps) {
  return (
    <section
      aria-label="Last Minute Revision hero"
      className="mx-auto w-full max-w-[1120px] px-4 md:px-6"
    >
      <motion.div
        initial={{ opacity: 1, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="hero-surface relative h-[182px] sm:h-[198px] md:h-[322px] lg:h-[336px] w-full overflow-hidden rounded-[24px] shadow-[0_18px_42px_-20px_rgba(41,72,63,0.38)]"
      >
        {/* Subtle ambient lighting glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 md:h-80 md:w-80 rounded-full bg-white/18 blur-3xl"
        />

        {/* Reference-inspired abstract rounded sage geometric arch behind books */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-[4%] md:right-[7%] h-[78%] md:h-[82%] w-[48%] sm:w-[45%] md:w-[41%] rounded-tl-[40px] md:rounded-tl-[72px] rounded-tr-[24px] md:rounded-tr-[42px] bg-[#C8DACF]/55"
        />

        {/* Subtle bottom shelf plane grounding the books */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[13px] md:h-[22px]"
          style={{
            background:
              "linear-gradient(180deg, rgba(25,40,34,0.09) 0%, rgba(25,40,34,0.02) 45%, rgba(255,255,255,0.08) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[12px] md:bottom-[21px] right-[2%] h-[1px] w-[54%] bg-[#192822]/12"
        />

        {/* Left Side Typography */}
        <div className="relative z-20 flex h-full max-w-[49%] sm:max-w-[50%] md:max-w-[46%] flex-col justify-center pl-4 pr-1 sm:pl-6 md:pl-12 lg:pl-14">
          {/* Small pastel yellow tab accent inspired by reference top pill */}
          <span
            aria-hidden="true"
            className="mb-2 md:mb-3.5 inline-block h-[4px] md:h-[5px] w-7 md:w-10 rounded-full bg-[#E8F875] shadow-[0_2px_10px_rgba(232,248,117,0.45)]"
          />

          <p className="text-[9.5px] sm:text-[10.5px] md:text-[12px] font-semibold uppercase tracking-[0.13em] text-white/92">
            CBSE Class 12 • 2027
          </p>

          <h1 className="mt-1 md:mt-2 text-[22px] sm:text-[26px] md:text-[49px] lg:text-[56px] font-extrabold leading-[1.03] tracking-[-0.035em] text-white drop-shadow-[0_2px_14px_rgba(25,40,34,0.14)]">
            Last Minute
            <br />
            Revision<span className="text-[#E8F875]">.</span>
          </h1>
        </div>

        {/* Right Side: 3D Vertical Pastel Book Collection + Prominent BST Book */}
        <div className="absolute bottom-[12px] md:bottom-[21px] right-[6px] sm:right-[12px] md:right-[30px] lg:right-[46px] z-10 flex h-[78%] md:h-[82%] w-[51%] sm:w-[49%] md:w-[50%] max-w-[500px] items-end justify-end">
          {/* Pastel vertical book row */}
          <div
            aria-hidden="true"
            className="relative flex h-full w-full items-end justify-end pr-[14px] sm:pr-[20px] md:pr-[38px]"
          >
            {/* Unified floor contact shadow beneath the row */}
            <div className="pointer-events-none absolute -bottom-[3px] md:-bottom-[4px] right-[6px] h-2.5 md:h-4 w-[86%] rounded-[50%] bg-[#192822]/26 blur-[5px] md:blur-[8px]" />

            {PASTEL_SPINES.map((book) => (
              <motion.div
                key={book.id}
                animate={{ y: [0, book.floatOffset, 0] }}
                transition={{
                  duration: book.floatDuration,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className={`relative shrink-0 origin-bottom ${
                  book.hideOnTiny ? "hidden md:block" : "block"
                }`}
                style={{
                  height: `${book.heightPct}%`,
                  width: `${book.widthPct}%`,
                  marginLeft: "-1px",
                }}
              >
                {/* Recessed cream-white top page edge block */}
                <div
                  className="book-page-edges absolute inset-x-[12%] -top-[4px] md:-top-[6px] rounded-t-[2px] border-x border-t border-[#D9D3C4]/80"
                  style={{ height: `${book.pageCapHeight}px` }}
                />

                {/* Curved 3D matte cloth spine */}
                <div
                  className="relative h-full w-full overflow-hidden rounded-t-[4px] md:rounded-t-[6px] rounded-b-[1px]"
                  style={{
                    background: `linear-gradient(90deg, ${book.shadow} 0%, ${book.color} 18%, ${book.highlight} 38%, ${book.color} 68%, ${book.shadow} 100%)`,
                    boxShadow:
                      "inset 0 2px 3px rgba(255,255,255,0.28), inset 0 -4px 6px rgba(0,0,0,0.12), -2px 0 6px rgba(25,40,34,0.12)",
                  }}
                >
                  {/* Subtle top lighting sheen */}
                  <div
                    className="absolute inset-x-0 top-0 h-[12%]"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(255,255,255,0.24) 0%, transparent 100%)",
                    }}
                  />

                  {/* Minimalist debossed horizontal spine bands */}
                  {book.bands?.map((band, idx) => (
                    <span
                      key={idx}
                      className="absolute inset-x-0 block"
                      style={{
                        top: band.top,
                        height: band.height,
                        backgroundColor: band.color || "#FFFFFF",
                        opacity: band.opacity ?? 0.28,
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            ))}

            {/* Leaning dusty mauve book on the right edge (direct nod to reference image) */}
            <motion.div
              animate={{ rotate: [16, 15, 16] }}
              transition={{ duration: 7.2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute bottom-0 right-[2px] md:right-[8px] origin-bottom-left"
              style={{ height: "68%", width: "9.4%" }}
            >
              <div
                className="book-page-edges absolute inset-x-[12%] -top-[5px] rounded-t-[2px] border-x border-t border-[#D9D3C4]/80"
                style={{ height: "6px" }}
              />
              <div
                className="h-full w-full rounded-t-[4px] md:rounded-t-[6px]"
                style={{
                  background:
                    "linear-gradient(90deg, #7C4465 0%, #A9648C 22%, #C986AC 44%, #9E5881 74%, #6D3858 100%)",
                  boxShadow:
                    "inset 0 2px 3px rgba(255,255,255,0.2), -3px 2px 8px rgba(25,40,34,0.22)",
                }}
              />
            </motion.div>
          </div>

          {/* Prominent Business Studies Revision Book facing slightly toward viewer */}
          {featuredProduct ? (
            <motion.button
              type="button"
              onClick={onFocusProduct}
              aria-label={`View ${featuredProduct.title} revision PDF`}
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute bottom-[1px] md:bottom-[2px] left-[8%] sm:left-[10%] md:left-[2%] z-30 cursor-pointer rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8F875]"
            >
              <BookMockup3D
                product={featuredProduct}
                variant="hero"
                priority
                interactive
              />
            </motion.button>
          ) : null}
        </div>
      </motion.div>
    </section>
  );
}
