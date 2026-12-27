"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { POLICIES, type PolicyKey } from "@/data/policies";

interface PolicyModalProps {
  policyKey: PolicyKey | null;
  onClose: () => void;
}

export function PolicyModal({ policyKey, onClose }: PolicyModalProps) {
  const policy = policyKey ? POLICIES[policyKey] : null;

  useEffect(() => {
    if (!policyKey) return;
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
  }, [policyKey, onClose]);

  return (
    <AnimatePresence>
      {policy ? (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={policy.title}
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
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[82dvh] w-full md:max-w-[480px] overflow-hidden rounded-t-[26px] md:rounded-[24px] bg-white shadow-[0_24px_60px_-16px_rgba(25,40,34,0.28)]"
          >
            <div className="flex items-center justify-between border-b border-[#192822]/[0.07] px-5 py-4">
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#192822]">
                {policy.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close policy dialog"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F8F9F6] text-[#192822] transition-colors hover:bg-[#ECEFEA]"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div
              className="max-h-[64dvh] space-y-4 overflow-y-auto px-5 py-5"
              style={{
                paddingBottom: "max(24px, env(safe-area-inset-bottom))",
              }}
            >
              {policy.sections.map((section) => (
                <div key={section.heading}>
                  <h3 className="text-[13px] font-bold text-[#192822]">
                    {section.heading}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#52655D]">
                    {section.body}
                  </p>
                </div>
              ))}

              <div className="pt-2">
                <Link
                  href={policy.href}
                  onClick={onClose}
                  className="text-[12px] font-semibold text-[#29483F] underline decoration-[#78988E]/60 underline-offset-4"
                >
                  Open standalone page
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
