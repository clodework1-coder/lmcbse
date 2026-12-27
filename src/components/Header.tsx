"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

interface HeaderProps {
  onOpenBag?: () => void;
  itemCount?: number;
}

export function Header({ onOpenBag, itemCount = 1 }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 h-[62px] md:h-[66px] w-full transition-colors duration-300 ${
        scrolled
          ? "bg-[#F8F9F6]/88 backdrop-blur-md border-b border-[#192822]/[0.06]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1120px] items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl py-1 pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29483F]"
          aria-label={`${STORE_CONFIG.brandName} Home`}
        >
          {/* Minimalist open-book geometric mark */}
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#29483F] text-white shadow-[0_3px_10px_rgba(41,72,63,0.18)] transition-transform duration-300 group-hover:scale-[1.04]">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M12 6.6C10.5 5.4 8.3 4.8 5.2 4.8C4.45 4.8 3.85 5.4 3.85 6.15V17.1C3.85 17.85 4.45 18.45 5.2 18.45C8.1 18.45 10.35 19.05 12 20.35C13.65 19.05 15.9 18.45 18.8 18.45C19.55 18.45 20.15 17.85 20.15 17.1V6.15C20.15 5.4 19.55 4.8 18.8 4.8C15.7 4.8 13.5 5.4 12 6.6Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M12 6.8V20.1"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <circle cx="17" cy="4.4" r="2.2" fill="#E8F875" />
            </svg>
          </span>
          <span className="text-[15.5px] md:text-[16.5px] font-bold tracking-[-0.025em] text-[#192822]">
            {STORE_CONFIG.brandName}
          </span>
        </Link>

        {onOpenBag ? (
          <button
            type="button"
            onClick={onOpenBag}
            aria-label="Open quick bag"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#192822] transition-colors duration-200 hover:bg-[#192822]/[0.06] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29483F]"
          >
            <ShoppingBag className="h-[20px] w-[20px]" strokeWidth={1.8} />
            {itemCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute right-[7px] top-[7px] h-[7px] w-[7px] rounded-full bg-[#29483F] ring-2 ring-[#F8F9F6]"
              />
            ) : null}
          </button>
        ) : (
          <Link
            href="/"
            aria-label="Back to store"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#192822] transition-colors duration-200 hover:bg-[#192822]/[0.06]"
          >
            <ShoppingBag className="h-[20px] w-[20px]" strokeWidth={1.8} />
          </Link>
        )}
      </div>
    </header>
  );
}
