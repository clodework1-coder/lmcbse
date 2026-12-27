import type { Metadata } from "next";
import { PolicyPageView } from "@/components/PolicyPageView";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "Refund Policy for LastMinuteCBSE digital revision PDFs.",
};

export default function RefundPolicyPage() {
  return <PolicyPageView policyKey="refund" />;
}
