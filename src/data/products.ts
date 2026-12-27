export interface PreviewPage {
  id: string;
  label: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  checkoutTitle: string;
  subtitle: string;
  metadata: string;
  chapters: number;
  pages: number;
  format: "PDF";
  language: string;
  paymentType: string;
  description: string;
  highlights: string[];
  priceInr: number;
  coverImage: string;
  coverAlt: string;
  /** Soft pastel showcase backdrop matching the book cover palette */
  showcaseBg: string;
  /** Hardcover spine & edge accents for the 3D mockup */
  spineColor: string;
  spineDarkColor: string;
  /** Filename inside Supabase private storage bucket (never exposed in /public) */
  storagePath: string;
  /** Clean download filename shown to verified customers */
  downloadFilename: string;
  previewPages: PreviewPage[];
  active: boolean;
}

function parsePrice(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const ALL_PRODUCTS: Product[] = [
  {
    id: "bst-class-12-2027",
    slug: "business-studies-class-12-2027",
    title: "Business Studies",
    checkoutTitle: "Business Studies Revision Pack 2027",
    subtitle: "Class 12 • Boards 2027",
    metadata: "12 Chapters • 40 Pages • PDF",
    chapters: 12,
    pages: 40,
    format: "PDF",
    language: "English",
    paymentType: "One-time payment",
    description:
      "Prepare smarter for CBSE Boards 2027! Get a complete 40-page Business Studies revision pack designed for Class 12 students.",
    highlights: [
      "All 12 Chapters",
      "24 Important Questions with Answers",
      "12 Adapted Previous Year Questions",
      "12 Solved Case Studies",
      "36 MCQs with Explanations",
      "12 Quick Revision Sheets",
      "10 Marks Practice Test",
      "Easy English Language",
    ],
    priceInr: parsePrice(process.env.NEXT_PUBLIC_BST_PRICE, 49),
    coverImage: "/images/books/bst-cover.webp",
    coverAlt:
      "LastMinuteCBSE Business Studies Class 12 Boards 2027 revision PDF cover",
    showcaseBg: "linear-gradient(155deg, #ECE8DF 0%, #F5F1E8 48%, #E3ECE5 100%)",
    spineColor: "#062140",
    spineDarkColor: "#021226",
    storagePath:
      process.env.BST_STORAGE_PATH?.trim() || "LastMinuteCBSE-BST-2027.pdf",
    downloadFilename: "LastMinuteCBSE-BST-2027.pdf",
    previewPages: [
      {
        id: "cover",
        label: "Cover",
        src: "/images/preview/bst-cover.webp",
        alt: "Business Studies Class 12 revision pack original cover page",
        width: 1080,
        height: 1737,
      },
      {
        id: "index",
        label: "Chapter Index",
        src: "/images/preview/bst-index.webp",
        alt: "Business Studies chapter index listing all 12 chapters",
        width: 1080,
        height: 1737,
      },
      {
        id: "sample",
        label: "Sample Page",
        src: "/images/preview/bst-sample.webp",
        alt: "Sample quick revision sheet from Chapter 1: Nature and Significance of Management",
        width: 1080,
        height: 1737,
      },
    ],
    active: true,
  },
];

export const ACTIVE_PRODUCTS: Product[] = ALL_PRODUCTS.filter((p) => p.active);

export function getProductById(id: string): Product | undefined {
  return ACTIVE_PRODUCTS.find((p) => p.id === id);
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
