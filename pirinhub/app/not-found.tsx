import { headers } from "next/headers";
export default async function Missing() {
  const bg = (await headers()).get("x-language") === "bg";
  return (
    <section className="wrap">
      <h1>404</h1>
      <h2>{bg ? "Страницата не е намерена" : "Page not found"}</h2>
      <a href={bg ? "/bg" : "/en"}>RazlogHub</a>
    </section>
  );
}
