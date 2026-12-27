import type { Metadata } from "next";
import { PolicyPageView } from "@/components/PolicyPageView";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for LastMinuteCBSE digital revision packs.",
};

export default function PrivacyPage() {
  return <PolicyPageView policyKey="privacy" />;
}
