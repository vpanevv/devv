"use client";
import { usePathname } from "next/navigation";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const bg = usePathname().startsWith("/bg");
  return (
    <section className="wrap">
      <h2>{bg ? "Възникна грешка" : "Unable to load this page"}</h2>
      <button className="btn" onClick={reset}>
        {bg ? "Опитайте отново" : "Try again"}
      </button>
    </section>
  );
}
