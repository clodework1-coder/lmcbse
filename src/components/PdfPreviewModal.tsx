"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { formatInr, type Product } from "@/data/products";

interface PdfPreviewModalProps {
  product: Product | null;
  onClose: () => void;
  onBuyNow: (product: Product) => void;
  paymentsEnabled?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

export function PdfPreviewModal({
  product,
  onClose,
  onBuyNow,
  paymentsEnabled = false,
}: PdfPreviewModalProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{
    x: number;
    y: number;
    origX: number;
    origY: number;
  } | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const lastTapRef = useRef<number>(0);

  const pages = product?.previewPages ?? [];
  const total = pages.length;
  const activePage = pages[index];

  const resetTransform = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goTo = useCallback(
    (nextIndex: number) => {
      if (total === 0) return;
      const clamped = Math.max(0, Math.min(total - 1, nextIndex));
      if (clamped === index) return;
      setDirection(clamped > index ? 1 : -1);
      setIndex(clamped);
      resetTransform();
    },
    [index, total, resetTransform]
  );

  // Reset modal state and preload all 3 sample pages for instant zero-flash navigation
  useEffect(() => {
    if (!product) return;
    setIndex(0);
    setDirection(0);
    resetTransform();

    if (typeof window !== "undefined") {
      product.previewPages.forEach((p) => {
        const img = new window.Image();
        img.src = p.src;
      });
    }
  }, [product, resetTransform]);

  // Body scroll lock & keyboard shortcuts
  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goTo(index + 1);
      if (e.key === "ArrowLeft") goTo(index - 1);
      if (e.key === "+" || e.key === "=") {
        setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.4).toFixed(2))));
      }
      if (e.key === "-") {
        setZoom((z) => {
          const next = Math.max(MIN_ZOOM, Number((z - 0.4).toFixed(2)));
          if (next === 1) setPan({ x: 0, y: 0 });
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [product, index, goTo, onClose]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      if (zoom > 1.02) {
        panStartRef.current = {
          x: t.clientX,
          y: t.clientY,
          origX: pan.x,
          origY: pan.y,
        };
      } else {
        touchStartRef.current = { x: t.clientX, y: t.clientY };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartDistRef.current;
      const nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, pinchStartZoomRef.current * ratio)
      );
      setZoom(nextZoom);
      if (nextZoom <= 1.02) setPan({ x: 0, y: 0 });
      return;
    }

    if (e.touches.length === 1 && zoom > 1.02 && panStartRef.current) {
      const t = e.touches[0];
      const maxOffset = (zoom - 1) * 160;
      const nextX = Math.max(
        -maxOffset,
        Math.min(maxOffset, panStartRef.current.origX + (t.clientX - panStartRef.current.x))
      );
      const nextY = Math.max(
        -maxOffset,
        Math.min(maxOffset, panStartRef.current.origY + (t.clientY - panStartRef.current.y))
      );
      setPan({ x: nextX, y: nextY });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    pinchStartDistRef.current = null;
    panStartRef.current = null;

    if (touchStartRef.current && e.changedTouches.length === 1 && zoom <= 1.02) {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - touchStartRef.current.x;
      const dy = endY - touchStartRef.current.y;

      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx < 0) goTo(index + 1);
        else goTo(index - 1);
      } else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        // Double-tap zoom
        const now = Date.now();
        if (now - lastTapRef.current < 280) {
          setZoom(1.8);
        }
        lastTapRef.current = now;
      }
    } else if (zoom > 1.02 && e.changedTouches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        resetTransform();
      }
      lastTapRef.current = now;
    }

    touchStartRef.current = null;
  };

  const adjustZoom = (delta: number) => {
    setZoom((current) => {
      const next = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, Number((current + delta).toFixed(2)))
      );
      if (next <= 1.02) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  return (
    <AnimatePresence>
      {product && activePage ? (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.title} PDF preview`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#192822]/52 backdrop-blur-[3px]"
          />

          {/* Mobile Bottom-Sheet / Desktop Modal */}
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.4 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-[90dvh] md:h-[88dvh] md:max-h-[820px] w-full md:max-w-[540px] flex-col overflow-hidden rounded-t-[28px] md:rounded-[28px] bg-[#F8F9F6] shadow-[0_-12px_40px_rgba(25,40,34,0.22)]"
          >
            {/* Mobile Sheet Drag Handle */}
            <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#192822]/15" />
            </div>

            {/* Modal Header */}
            <div className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-2 md:px-5 md:pt-4 border-b border-[#192822]/[0.06]">
              <div className="min-w-0">
                <p className="truncate text-[14.5px] md:text-[15.5px] font-bold tracking-[-0.02em] text-[#192822]">
                  {product.title}
                </p>
                <p className="text-[11.5px] font-medium text-[#78988E]">
                  Sample Preview • {index + 1} of {total}
                </p>
              </div>

              <div className="flex items-center gap-1">
                {/* Zoom controls */}
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.4)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#192822] transition-colors hover:bg-[#192822]/[0.06] disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(0.4)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#192822] transition-colors hover:bg-[#192822]/[0.06] disabled:opacity-30"
                >
                  <Plus className="h-4 w-4" />
                </button>
                {zoom > 1.02 ? (
                  <button
                    type="button"
                    onClick={resetTransform}
                    aria-label="Reset zoom"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#29483F] transition-colors hover:bg-[#192822]/[0.06]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="ml-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#192822] shadow-[0_2px_8px_rgba(25,40,34,0.08)] transition-colors hover:bg-[#ECEFEA]"
                >
                  <X className="h-[18px] w-[18px]" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Interactive Swipe & Zoom Sample Page Canvas */}
            <div
              className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#ECEFE9] px-4 py-3 touch-none select-none"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onContextMenu={(e) => e.preventDefault()}
            >
              {/* Desktop Prev / Next Arrows */}
              {index > 0 ? (
                <button
                  type="button"
                  onClick={() => goTo(index - 1)}
                  aria-label="Previous sample page"
                  className="hidden md:flex absolute left-3 z-20 h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/92 text-[#192822] shadow-md transition-transform hover:scale-105"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              ) : null}

              {index < total - 1 ? (
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  aria-label="Next sample page"
                  className="hidden md:flex absolute right-3 z-20 h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/92 text-[#192822] shadow-md transition-transform hover:scale-105"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              ) : null}

              <AnimatePresence initial={false} mode="wait" custom={direction}>
                <motion.div
                  key={activePage.id}
                  custom={direction}
                  initial={{ opacity: 0, x: direction >= 0 ? 36 : -36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction >= 0 ? -36 : 36 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex h-full w-full items-center justify-center"
                >
                  <div
                    className="relative h-full max-h-full aspect-[460/740] overflow-hidden rounded-[12px] bg-white shadow-[0_14px_34px_-12px_rgba(25,40,34,0.28)] ring-1 ring-[#192822]/[0.06]"
                    style={{
                      transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                      transition: pinchStartDistRef.current
                        ? "none"
                        : "transform 180ms cubic-bezier(0.22,1,0.36,1)",
                    }}
                  >
                    <Image
                      src={activePage.src}
                      alt={activePage.alt}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 92vw, 440px"
                      className="object-contain"
                      priority
                      loading="eager"
                      draggable={false}
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Page Indicator Pills */}
            <div className="flex items-center justify-center gap-2 bg-[#F8F9F6] px-4 py-2.5 border-t border-[#192822]/[0.05]">
              {pages.map((p, i) => {
                const isActive = i === index;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => goTo(i)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all duration-200 ${
                      isActive
                        ? "bg-[#29483F] text-white shadow-[0_3px_10px_rgba(41,72,63,0.24)]"
                        : "bg-white text-[#52655D] ring-1 ring-[#192822]/[0.08] hover:text-[#192822]"
                    }`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Fixed Bottom Buy Now Bar */}
            <div
              className="flex items-center justify-between gap-4 border-t border-[#192822]/[0.07] bg-white px-4 pt-3 md:px-5 md:py-3.5"
              style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}
            >
              <div>
                <p className="text-[19px] font-bold leading-none tracking-[-0.025em] text-[#192822] tabular-nums">
                  {formatInr(product.priceInr)}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#78988E]">
                  {product.chapters} Chapters • {product.pages} Pages • PDF
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onBuyNow(product)}
                className="flex h-[46px] flex-1 max-w-[220px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] bg-[#29483F] px-5 text-[14.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(41,72,63,0.5)] transition-colors hover:bg-[#203932]"
              >
                <span>Buy Now</span>
                <ArrowUpRight className="h-[16px] w-[16px]" strokeWidth={2.2} />
              </motion.button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
