import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { headers } from "next/headers";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={(await headers()).get("x-language") === "bg" ? "bg" : "en"}>
      <body>{children}</body>
    </html>
  );
}
