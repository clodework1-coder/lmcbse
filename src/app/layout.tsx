import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { STORE_CONFIG } from "@/config/store";
import { MetaPixel } from "@/components/MetaPixel";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F8F9F6",
};

export const metadata: Metadata = {
  metadataBase: new URL(STORE_CONFIG.siteUrl),
  title: {
    default: "LastMinuteCBSE — Class 12 CBSE Revision PDFs (2027)",
    template: "%s | LastMinuteCBSE",
  },
  description:
    "Prepare smarter for CBSE Boards 2027. Complete 40-page Class 12 Business Studies revision PDF with 12 chapters, solved case studies, PYQs, MCQs, and practice test. ₹49 one-time payment.",
  keywords: [
    "CBSE Class 12",
    "Business Studies revision PDF",
    "LastMinuteCBSE",
    "Boards 2027",
    "Class 12 revision notes",
  ],
  openGraph: {
    type: "website",
    siteName: STORE_CONFIG.brandName,
    title: "LastMinuteCBSE — Class 12 Business Studies Revision PDF (₹49)",
    description:
      "12 chapters • 40 pages • 24 Q&As • 12 PYQs • 12 solved case studies • 36 MCQs • 10-mark practice test. Digital PDF in easy English.",
    images: [
      {
        url: "/images/og/bst-promo.jpg",
        width: 1200,
        height: 1200,
        alt: "LastMinuteCBSE Class 12 Business Studies Revision PDF ₹49",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LastMinuteCBSE — Class 12 Business Studies Revision PDF (₹49)",
    description:
      "12 chapters • 40 pages • Digital PDF • English • ₹49 one-time payment.",
    images: ["/images/og/bst-promo.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="antialiased selection:bg-[#E8F875] selection:text-[#192822]">
        <MetaPixel />
        {children}
      </body>
    </html>
  );
}
