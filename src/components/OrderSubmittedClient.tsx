"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { formatInr } from "@/data/products";

interface SubmittedSummary {
  orderCode: string;
  productTitle: string;
  amountInr: number;
  verificationNotice?: string;
}

export function OrderSubmittedClient({
  fallbackAmountInr,
  fallbackTitle,
}: {
  fallbackAmountInr: number;
  fallbackTitle: string;
}) {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("order")?.trim() || "";
  const [summary, setSummary] = useState<SubmittedSummary>({
    orderCode: orderCode || "—",
    productTitle: fallbackTitle,
    amountInr: fallbackAmountInr,
    verificationNotice: STORE_CONFIG.verificationNotice,
  });

  useEffect(() => {
    if (!orderCode) return;
    try {
      const raw = window.sessionStorage.getItem(`lmc_order_${orderCode}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SubmittedSummary>;
        setSummary({
          orderCode: parsed.orderCode || orderCode,
          productTitle: parsed.productTitle || fallbackTitle,
          amountInr:
            typeof parsed.amountInr === "number"
              ? parsed.amountInr
              : fallbackAmountInr,
          verificationNotice:
            parsed.verificationNotice || STORE_CONFIG.verificationNotice,
        });
      }
    } catch {
      // sessionStorage unavailable
    }
  }, [orderCode, fallbackAmountInr, fallbackTitle]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[24px] bg-white p-6 text-center shadow-[0_14px_38px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05] md:p-9"
    >
      {/* Animated Clock Icon */}
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.16, 1], opacity: [0.45, 0.12, 0.45] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 rounded-full bg-[#E8F875]"
        />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#29483F] text-white shadow-[0_8px_20px_-6px_rgba(41,72,63,0.45)]">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle
              cx="14"
              cy="14"
              r="10.5"
              stroke="currentColor"
              strokeWidth="2.1"
            />
            <motion.line
              x1="14"
              y1="14"
              x2="14"
              y2="7.5"
              stroke="#E8F875"
              strokeWidth="2.2"
              strokeLinecap="round"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "14px 14px" }}
            />
            <motion.line
              x1="14"
              y1="14"
              x2="18.8"
              y2="16.2"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "14px 14px" }}
            />
            <circle cx="14" cy="14" r="1.4" fill="#E8F875" />
          </svg>
        </div>
      </div>

      <h1 className="mt-5 text-[21px] md:text-[24px] font-extrabold tracking-[-0.025em] text-[#192822]">
        Payment Details Submitted Successfully
      </h1>

      <div className="mt-5 rounded-[18px] bg-[#F8F9F6] p-4 text-left ring-1 ring-[#192822]/[0.06]">
        <div className="flex items-center justify-between py-1.5 text-[13px]">
          <span className="font-medium text-[#52655D]">Order ID</span>
          <span className="font-mono font-bold text-[#192822]">
            {summary.orderCode}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#192822]/[0.06] py-1.5 text-[13px]">
          <span className="font-medium text-[#52655D]">Product</span>
          <span className="font-semibold text-[#192822] text-right max-w-[60%]">
            {summary.productTitle}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#192822]/[0.06] py-1.5 text-[13px]">
          <span className="font-medium text-[#52655D]">Amount</span>
          <span className="font-bold text-[#192822] tabular-nums">
            {formatInr(summary.amountInr)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#192822]/[0.06] pt-2 text-[13px]">
          <span className="font-medium text-[#52655D]">Status</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-900">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Pending Verification
          </span>
        </div>
      </div>

      <p className="mt-5 text-[13.5px] leading-relaxed text-[#44564E]">
        Thank you for your order! Your payment will be manually verified, usually within 15–30 minutes. Once approved, your PDF will be delivered to your email automatically.
      </p>

      <p className="mt-3 text-[11.5px] text-[#78988E]">
        Please keep your Order ID for reference. Support: {STORE_CONFIG.supportEmail}
      </p>

      <div className="mt-6 border-t border-[#192822]/[0.06] pt-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#29483F] hover:opacity-75"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to store</span>
        </Link>
      </div>
    </motion.div>
  );
}
