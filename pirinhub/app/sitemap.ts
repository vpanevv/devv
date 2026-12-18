import { directory, preview, site } from "@/lib/db";
import { servicePath } from "@/lib/city";
import { includesService } from "@/lib/search";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  if (preview) return [];
  const { categories, businesses } = await directory();
  const paths = [
    "",
    "/about",
    "/contact",
    "/categories",
    ...businesses.map((b) => "/business/" + b.slug),
  ];
  if (businesses.length) paths.push("/businesses");
  return (["en", "bg"] as const).flatMap((l) => [
    ...paths.map((path) => ({ url: site + "/" + l + path })),
    ...categories
      .filter((c) =>
        businesses.some((b) => includesService(b, categories, c.id)),
      )
      .map((c) => ({ url: site + servicePath(l, c.id) })),
  ]);
}
