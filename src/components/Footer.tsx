"use client";

import Link from "next/link";
import { STORE_CONFIG } from "@/config/store";
import type { PolicyKey } from "@/data/policies";

interface FooterProps {
  onOpenPolicy?: (key: PolicyKey) => void;
  hasStickyBarPadding?: boolean;
}

export function Footer({ onOpenPolicy, hasStickyBarPadding = false }: FooterProps) {
  const linkClass =
    "cursor-pointer transition-colors duration-200 hover:text-[#192822] focus:outline-none focus-visible:underline";

  return (
    <footer
      className={`mx-auto w-full max-w-[1120px] px-4 pt-10 text-center md:px-6 md:pt-14 ${
        hasStickyBarPadding ? "pb-24 md:pb-24" : "pb-10 md:pb-12"
      }`}
    >
      <div className="border-t border-[#192822]/[0.07] pt-7">
        <p className="text-[12.5px] font-semibold text-[#192822]">
          © {STORE_CONFIG.copyrightYear} {STORE_CONFIG.brandName}
        </p>

        <nav
          aria-label="Legal and contact links"
          className="mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[12px] font-medium text-[#52655D]"
        >
          {onOpenPolicy ? (
            <>
              <button
                type="button"
                onClick={() => onOpenPolicy("privacy")}
                className={linkClass}
              >
                Privacy Policy
              </button>
              <span aria-hidden="true" className="text-[#B9CEC1]">
                •
              </span>
              <button
                type="button"
                onClick={() => onOpenPolicy("refund")}
                className={linkClass}
              >
                Refund Policy
              </button>
              <span aria-hidden="true" className="text-[#B9CEC1]">
                •
              </span>
              <button
                type="button"
                onClick={() => onOpenPolicy("contact")}
                className={linkClass}
              >
                Contact
              </button>
            </>
          ) : (
            <>
              <Link href="/privacy" className={linkClass}>
                Privacy Policy
              </Link>
              <span aria-hidden="true" className="text-[#B9CEC1]">
                •
              </span>
              <Link href="/refund-policy" className={linkClass}>
                Refund Policy
              </Link>
              <span aria-hidden="true" className="text-[#B9CEC1]">
                •
              </span>
              <Link href="/contact" className={linkClass}>
                Contact
              </Link>
            </>
          )}
        </nav>

        <p className="mt-2.5 text-[11px] font-normal text-[#78988E]">
          {STORE_CONFIG.disclaimer}
        </p>
      </div>
    </footer>
  );
}
