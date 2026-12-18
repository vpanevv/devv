"use client";
import { useEffect, useState } from "react";
import { translator, type Lang } from "@/lib/model";
type Props = {
  consent: boolean;
  l: Lang;
  source: string;
  topic?: string;
  count: number;
  filters: boolean;
  term?: string;
};
export function Tracker({
  consent,
  l,
  source,
  topic,
  count,
  filters,
  term,
}: Props) {
  const t = translator(l),
    [choice, set] = useState("");
  useEffect(() => {
    let saved: string | null;
    try {
      saved = localStorage.getItem("analytics");
    } catch {
      return;
    }
    if (
      saved === "no" ||
      (consent && saved !== "yes") ||
      navigator.doNotTrack === "1"
    )
      return;
    function send(kind: string, element?: HTMLElement | null) {
      const business_id = element?.dataset.business || element?.dataset.profile;
      fetch("/api/event", {
        method: "POST",
        keepalive: true,
        body: JSON.stringify({
          kind,
          business_id,
          source: element?.dataset.source || source,
          topic: business_id ? undefined : topic,
          count,
          consent: saved === "yes",
        }),
      }).catch(() => {});
    }
    const profile = document.querySelector<HTMLElement>("[data-profile]");
    if (profile) send("business_profile_view", profile);
    else {
      if (source === "category" || source === "location")
        send(source + "_view");
      if (term) {
        send("search_performed");
        if (!count) send("search_no_results");
      }
      if (filters) send("filter_applied");
    }
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            send("business_impression", e.target as HTMLElement);
            obs.unobserve(e.target);
          }
        }),
      { threshold: 0.35 },
    );
    document
      .querySelectorAll("[data-business]")
      .forEach((el) => obs.observe(el));
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLElement>("[data-action]");
      if (a)
        send(
          a.dataset.action!,
          a.closest<HTMLElement>("[data-business],[data-profile]"),
        );
    };
    document.addEventListener("click", click);
    return () => {
      obs.disconnect();
      document.removeEventListener("click", click);
    };
  }, [choice, consent, count, filters, source, term, topic]);
  function save(v: string) {
    localStorage.setItem("analytics", v);
    set(v);
  }
  return (
    <div className="consent">
      {t("Anonymous usage statistics", "Анонимна статистика")}{" "}
      <button onClick={() => save("yes")}>{t("Allow", "Разреши")}</button>
      <button onClick={() => save("no")}>{t("Decline", "Откажи")}</button>
      {choice && t("Saved", "Запазено")}
    </div>
  );
}
