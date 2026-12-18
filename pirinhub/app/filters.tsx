"use client";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { Grid2X2, List, SlidersHorizontal, X } from "lucide-react";
import { type Lang, type Params, translator } from "@/lib/model";
export function Filters({
  l,
  p,
  choices,
  flags,
  children,
}: {
  l: Lang;
  p: Params;
  choices: Record<string, [string, string[][]]>;
  flags: Params;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    router = useRouter(),
    [pending, start] = useTransition(),
    t = translator(l),
    base = "/" + l + "/businesses";
  function change(k: string, v: string) {
    const params = new URLSearchParams(p);
    if (k === "category") params.delete("service");
    if (v) params.set(k, v);
    else params.delete(k);
    start(() =>
      router.push(base + (params.size ? "?" + params : ""), { scroll: false }),
    );
  }
  const form = (
    <div className="filters">
      <div className="line">
        <strong>{t("Filters", "Филтри")}</strong>
        <a href={base}>{t("Clear all", "Изчисти")}</a>
      </div>
      {Object.entries(choices).map(
        ([k, [name, opts]]) =>
          opts.length > 0 && (
            <label key={k}>
              {name}
              <select
                name={k}
                value={p[k] || ""}
                onChange={(e) => change(k, e.target.value)}
              >
                <option value="">
                  {k === "sort"
                    ? t("Relevance", "Съответствие")
                    : t("All", "Всички")}
                </option>
                {opts.map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ),
      )}
      {Object.entries(flags).map(([k, v]) => (
        <label key={k}>
          <input
            type="checkbox"
            name={k}
            checked={!!p[k]}
            onChange={(e) => change(k, e.target.checked ? "on" : "")}
          />
          {v}
        </label>
      ))}
    </div>
  );
  return (
    <>
      <div className="chips">
        {Object.entries(p)
          .filter(([k, v]) => v && k !== "view")
          .map(([k, v]) => (
            <button key={k} onClick={() => change(k, "")}>
              {choices[k]?.[1].find((o) => o[0] === v)?.[1] || flags[k] || v}
              <X size={15} />
            </button>
          ))}
      </div>
      <div className="views">
        <button className="mobile" onClick={() => ref.current?.showModal()}>
          <SlidersHorizontal size={17} />
          {t("Filters", "Филтри")}
        </button>
        <button
          aria-pressed={p.view !== "list"}
          aria-label={t("Grid", "Решетка")}
          onClick={() => change("view", "")}
        >
          <Grid2X2 size={20} />
        </button>
        <button
          aria-pressed={p.view === "list"}
          aria-label={t("List", "Списък")}
          onClick={() => change("view", "list")}
        >
          <List size={20} />
        </button>
      </div>
      <dialog className="drawer" ref={ref}>
        <button
          aria-label={t("Close", "Затвори")}
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        {form}
        <button className="btn" onClick={() => ref.current?.close()}>
          {t("Show results", "Виж резултатите")}
        </button>
      </dialog>
      <div className="listing" aria-busy={pending}>
        <aside>{form}</aside>
        <div>{children}</div>
      </div>
    </>
  );
}
