import { NextRequest, NextResponse } from "next/server";
import { serviceId, servicePath } from "./lib/city";
export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  const [, l, page, id, city, ...extra] = url.pathname.split("/");
  if (url.pathname === "/") {
    url.pathname = req.cookies.get("lang")?.value === "bg" ? "/bg" : "/en";
    return NextResponse.redirect(url);
  }
  const original = url.href;
  if (l === "bg" || l === "en") {
    if (page === "locations" && !city) url.pathname = "/" + l + "/businesses";
    if (page === "services" && id && !extra.length && /^[a-z0-9-]+$/.test(id))
      url.pathname = servicePath(l, serviceId(id));
    url.searchParams.delete("area");
    url.searchParams.delete("location");
    if (original !== url.href) return NextResponse.redirect(url, 308);
  }
  const headers = new Headers(req.headers);
  headers.set("x-language", l);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/", "/bg/:path*", "/en/:path*"] };
