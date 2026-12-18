import { site, preview } from "@/lib/db";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: { userAgent: "*", disallow: preview ? "/" : ["/admin", "/api/"] },
    sitemap: site + "/sitemap.xml",
  };
}
