import type { MetadataRoute } from "next";
import { STORE_CONFIG } from "@/config/store";

export default function robots(): MetadataRoute.Robots {
  const base = STORE_CONFIG.siteUrl.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/order/", "/checkout", "/admin/"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
