import type { Metadata } from "next";
import { PolicyPageView } from "@/components/PolicyPageView";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact LastMinuteCBSE support for order or PDF download help.",
};

export default function ContactPage() {
  return <PolicyPageView policyKey="contact" />;
}
