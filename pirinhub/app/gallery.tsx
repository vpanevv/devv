"use client";
import { useRef } from "react";
import { X, Grid2X2, ChevronLeft, ChevronRight } from "lucide-react";
import { type Lang, translator } from "@/lib/model";
import { Cover } from "./fallback";
export function Gallery({
  images,
  name,
  l,
  icon,
}: {
  images: string[];
  name: string;
  l: Lang;
  icon?: number;
}) {
  const t = translator(l),
    ref = useRef<HTMLDialogElement>(null),
    rail = useRef<HTMLDivElement>(null);
  function move(n: number) {
    const el = rail.current;
    if (!el) return;
    const i =
      (Math.round(el.scrollLeft / el.clientWidth) + n + images.length) %
      images.length;
    el.scrollTo({
      left: i * el.clientWidth,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  function open(i: number) {
    ref.current?.showModal();
    const el = rail.current;
    if (el) el.scrollLeft = i * el.clientWidth;
  }
  if (!images.length)
    return (
      <div className="gallery">
        <Cover src="" name={name} icon={icon} />
      </div>
    );
  return (
    <div className="frame">
      <div className={"gallery g" + Math.min(5, images.length)}>
        {images.slice(0, 5).map((src, i) => (
          <button
            key={src}
            onClick={() => open(i)}
            aria-label={name + " " + (i + 1)}
          >
            <Cover src={src} name={name} icon={icon} />
          </button>
        ))}
      </div>
      <button className="allPhotos" onClick={() => open(0)}>
        <Grid2X2 size={17} />
        {t("View all photos", "Всички снимки")} ({images.length})
      </button>
      <dialog
        className="viewer"
        ref={ref}
        aria-label={name}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
      >
        <button
          className="exit"
          aria-label={t("Close", "Затвори")}
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <div ref={rail}>
          {images.map((src, i) => (
            <img
              key={src}
              src={src}
              alt={name + " " + (i + 1)}
              loading="lazy"
            />
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button
              className="prev"
              aria-label={t("Previous", "Предишна")}
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="next"
              aria-label={t("Next", "Следваща")}
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
