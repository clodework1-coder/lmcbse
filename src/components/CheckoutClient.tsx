"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { formatInr, type Product } from "@/data/products";
import type { PublicCheckoutConfig } from "@/lib/types";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { BookMockup3D } from "./BookMockup3D";

interface CheckoutClientProps {
  product: Product;
  config: PublicCheckoutConfig;
}

export function CheckoutClient({ product, config }: CheckoutClientProps) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [utr, setUtr] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [formStartedAt, setFormStartedAt] = useState<number>(0);

  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [qrDownloading, setQrDownloading] = useState(false);

  useEffect(() => {
    setFormStartedAt(Date.now());
  }, []);

  const hasValidQr = Boolean(config.upiQrImageUrl);

  const handleCopyUpi = async () => {
    if (!config.upiId) return;
    try {
      await navigator.clipboard.writeText(config.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = config.upiId;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  const handleDownloadQr = async () => {
    if (!config.upiQrImageUrl) return;
    setQrDownloading(true);
    try {
      const res = await fetch(config.upiQrImageUrl);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const ext = blob.type.includes("jpeg")
        ? "jpg"
        : blob.type.includes("webp")
        ? "webp"
        : "png";
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `LastMinuteCBSE-UPI-QR.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch {
      window.open(config.upiQrImageUrl, "_blank", "noopener,noreferrer");
    } finally {
      setQrDownloading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = customerName.trim();
    const cleanEmail = customerEmail.trim().toLowerCase();
    const cleanUtr = utr.replace(/\s+/g, "").toUpperCase();

    if (cleanName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (!/^[A-Z0-9]{10,26}$/.test(cleanUtr)) {
      setErrorMsg(
        "Please enter a valid UPI Transaction ID / UTR (10–26 letters or digits, usually 12 digits)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          customerName: cleanName,
          customerEmail: cleanEmail,
          utr: cleanUtr,
          website,
          formStartedAt,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        orderCode?: string;
        productTitle?: string;
        amountInr?: number;
        createdAt?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.orderCode) {
        setErrorMsg(
          data.error || "Unable to submit payment details. Please try again."
        );
        return;
      }

      try {
        window.sessionStorage.setItem(
          `lmc_order_${data.orderCode}`,
          JSON.stringify({
            orderCode: data.orderCode,
            productTitle: data.productTitle || product.checkoutTitle,
            amountInr: data.amountInr ?? product.priceInr,
            createdAt: data.createdAt,
            verificationNotice: config.verificationNotice,
          })
        );
      } catch {
        // sessionStorage unavailable
      }

      router.push(
        `/order/submitted?order=${encodeURIComponent(
          data.orderCode
        )}&product=${encodeURIComponent(product.id)}`
      );
    } catch {
      setErrorMsg(
        "Network error while submitting details. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[#F8F9F6] text-[#192822] flex flex-col">
        <Header itemCount={0} />

        <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-3 pb-10 md:px-6 md:pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#29483F] transition-opacity hover:opacity-75"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to store</span>
          </Link>

          <div className="mt-4">
            <h1 className="text-[22px] md:text-[28px] font-extrabold tracking-[-0.03em] text-[#192822]">
              Complete Your Order
            </h1>
            <p className="mt-1 text-[13px] md:text-[14px] text-[#52655D]">
              Pay via UPI and submit your transaction reference for automatic email delivery.
            </p>
          </div>

          {/* 24/7 Highlighted Verification Notice BEFORE payment */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-4 flex items-start gap-3 rounded-[18px] border border-[#29483F]/15 bg-[#EEF4EE] px-4 py-3.5 text-[#192822]"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#29483F] text-[#E8F875]">
              <Clock className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <p className="text-[13px] md:text-[13.5px] leading-relaxed text-[#2C423A]">
              {config.verificationNotice}
            </p>
          </motion.div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.05fr] md:items-start">
            {/* Left Column: Product Summary + Clean White UPI QR Card */}
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-[22px] bg-white p-4 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]">
                <div
                  className="flex h-[108px] w-[86px] shrink-0 items-center justify-center rounded-[14px]"
                  style={{ background: product.showcaseBg }}
                >
                  <BookMockup3D
                    product={product}
                    variant="mini"
                    interactive={false}
                    priority
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex rounded-full bg-[#EBF2ED] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.07em] text-[#29483F]">
                    Digital {product.format}
                  </span>
                  <h2 className="mt-1.5 text-[16px] md:text-[17px] font-bold leading-snug tracking-[-0.02em] text-[#192822]">
                    {product.checkoutTitle}
                  </h2>
                  <p className="mt-0.5 text-[12px] font-medium text-[#78988E]">
                    {product.chapters} Chapters • {product.pages} Pages •{" "}
                    {product.language}
                  </p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-[22px] font-extrabold tracking-[-0.03em] text-[#192822] tabular-nums">
                      {formatInr(product.priceInr)}
                    </span>
                    <span className="text-[11px] font-medium text-[#78988E]">
                      One-time payment
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean White UPI QR Payment Card */}
              <div className="rounded-[22px] bg-white p-5 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14.5px] md:text-[15.5px] font-extrabold tracking-[0.02em] text-[#192822] tabular-nums">
                    PAY VIA UPI — {formatInr(product.priceInr)}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F1E8] px-2.5 py-1 text-[11px] font-semibold text-[#29483F]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{config.upiRecipientName}</span>
                  </span>
                </div>

                {/* Unmodified Original QR Image Display */}
                <div className="mt-4 flex flex-col items-center justify-center rounded-[18px] bg-[#F8F9F6] p-5 ring-1 ring-[#192822]/[0.06]">
                  {hasValidQr ? (
                    <div className="rounded-[16px] bg-white p-3.5 shadow-[0_8px_24px_-12px_rgba(25,40,34,0.16)] ring-1 ring-[#192822]/[0.07]">
                      {/* Plain <img> preserves exact unmodified QR pixels without resizing, cropping, or re-encoding */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={config.upiQrImageUrl}
                        alt={`UPI payment QR code for ${config.upiRecipientName} (${config.upiId})`}
                        className="block h-auto w-[236px] max-w-full rounded-[10px]"
                      />
                    </div>
                  ) : null}

                  {config.upiId ? (
                    <div className="mt-3.5 w-full rounded-[12px] bg-white px-3.5 py-2.5 ring-1 ring-[#192822]/[0.07]">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#78988E]">
                        UPI ID
                      </p>
                      <p className="mt-0.5 break-all font-mono text-[13.5px] font-semibold text-[#192822]">
                        {config.upiId}
                      </p>
                    </div>
                  ) : null}

                  <div className="mt-3.5 grid w-full grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      disabled={!hasValidQr || qrDownloading}
                      className="flex h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-[#192822]/[0.12] bg-white px-3 text-[12.5px] font-semibold text-[#192822] transition-colors hover:bg-[#F5F1E8] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {qrDownloading ? "Downloading…" : "Download QR Code"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      disabled={!config.upiId}
                      className="flex h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-[#192822]/[0.12] bg-white px-3 text-[12.5px] font-semibold text-[#192822] transition-colors hover:bg-[#F5F1E8] disabled:opacity-50"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#29483F]" />
                          <span className="text-[#29483F]">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy UPI ID</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <ul className="mt-4 space-y-2 text-[13px] text-[#44564E]">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29483F]" />
                    <span>Scan the QR code or copy the UPI ID.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29483F]" />
                    <span>Complete your payment.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29483F]" />
                    <span>Submit your transaction ID.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29483F]" />
                    <span>Estimated verification time: 15–30 minutes.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#29483F]" />
                    <span>PDF delivered via email after verification.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Right Column: Customer Payment Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-[22px] bg-white p-5 md:p-6 shadow-[0_12px_32px_-18px_rgba(25,40,34,0.14)] ring-1 ring-[#192822]/[0.05]"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#78988E]">
                Submit Payment Details
              </p>
              <h2 className="mt-1 text-[18px] font-bold tracking-[-0.02em] text-[#192822]">
                Where should we email your PDF?
              </h2>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="customerName"
                    className="block text-[12.5px] font-semibold text-[#192822]"
                  >
                    Customer Name
                  </label>
                  <input
                    id="customerName"
                    name="customerName"
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={80}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 h-[48px] w-full rounded-[13px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 text-[14.5px] text-[#192822] placeholder:text-[#78988E]/80 focus:border-[#29483F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#29483F]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customerEmail"
                    className="block text-[12.5px] font-semibold text-[#192822]"
                  >
                    Email Address
                  </label>
                  <input
                    id="customerEmail"
                    name="customerEmail"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={160}
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 h-[48px] w-full rounded-[13px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 text-[14.5px] text-[#192822] placeholder:text-[#78988E]/80 focus:border-[#29483F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#29483F]/15"
                  />
                  <p className="mt-1 text-[11px] text-[#78988E]">
                    Your PDF download link will be emailed here after verification.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="utr"
                    className="block text-[12.5px] font-semibold text-[#192822]"
                  >
                    UPI Transaction ID / UTR
                  </label>
                  <input
                    id="utr"
                    name="utr"
                    type="text"
                    required
                    maxLength={32}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.toUpperCase())}
                    placeholder="e.g. 436128947512"
                    className="mt-1.5 h-[48px] w-full rounded-[13px] border border-[#192822]/[0.14] bg-[#F8F9F6] px-3.5 font-mono text-[14.5px] tracking-wide text-[#192822] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#78988E]/80 focus:border-[#29483F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#29483F]/15"
                  />
                  <p className="mt-1 text-[11px] text-[#78988E]">
                    Found on your UPI receipt (usually 12 digits). Duplicate UTRs are blocked.
                  </p>
                </div>

                {/* Hidden Honeypot Anti-Spam Trap */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
              </div>

              {errorMsg ? (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-[12px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.985 }}
                disabled={submitting}
                className="mt-5 flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#29483F] text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(41,72,63,0.48)] transition-colors hover:bg-[#203932] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Submitting…</span>
                  </>
                ) : (
                  <span>Submit Payment Details</span>
                )}
              </motion.button>

              <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[11.5px] font-medium text-[#78988E]">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  We never ask for OTP, UPI PIN, or bank credentials.
                </span>
              </p>
            </form>
          </div>
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}
