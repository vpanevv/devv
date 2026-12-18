"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import {
  defaults,
  inTown,
  type HomeConfig,
  localizeTaxonomy,
} from "@/lib/city";
import { type Data, type Lang } from "@/lib/model";
import { homeSchema } from "@/lib/validation";
import { Home } from "../catalog";
import { Logo } from "../controls";
type Props = {
  data: Data;
  publish: (v: HomeConfig) => Promise<void>;
  upload: (file: File) => Promise<string>;
  busy: boolean;
  popular: string[];
};
const labels = {
  featured: "Six featured categories",
  all: "All categories grid",
  spotlight: "Local spotlight",
  town: "Rooted in Razlog",
  recent: "New businesses",
  services: "Service links",
  partners: "Approved partners",
};
export function HomeEditor({ data, publish, upload, busy, popular }: Props) {
  const [h, set] = useState(data.settings.home || defaults),
    [preview, show] = useState<Lang | null>(null),
    [error, alert] = useState(""),
    [loading, wait] = useState(false);
  const categories = data.categories.filter((x) => !x.parent),
    businesses = data.businesses.filter(inTown);
  const [selected, select] = useState(businesses[0]?.id || "");
  function check() {
    const result = homeSchema.safeParse(h);
    alert(
      result.success
        ? ""
        : result.error.issues
            .map((x) => x.path.join(".") + " " + x.message)
            .join(" · "),
    );
    return result.success;
  }
  function image(key: string, name: string) {
    const src = key === "hero" || key === "town" ? h[key] : h.art[key] || "";
    function change(value: string) {
      set((prev) => {
        if (key === "hero" || key === "town") return { ...prev, [key]: value };
        const art = { ...prev.art };
        if (value) art[key] = value;
        else delete art[key];
        return { ...prev, art };
      });
    }
    return (
      <div key={key}>
        <label>
          {name}
          <input value={src} onChange={(e) => change(e.target.value)} />
        </label>
        <input
          aria-label={"Upload " + name}
          disabled={loading}
          type="file"
          accept="image/webp,image/jpeg,image/png"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              wait(true);
              change(await upload(file));
            } catch (e) {
              alert(String(e));
            } finally {
              wait(false);
            }
          }}
        />
      </div>
    );
  }
  return (
    <div className="panel homeEditor">
      <p>
        Changes stay in this editor until published. Uploaded photos are public
        immediately. Use only approved images of Razlog.
      </p>
      <div className="tools stickyTools">
        <button
          className="btn"
          disabled={loading}
          onClick={() => check() && show("en")}
        >
          Preview homepage
        </button>
        <button
          className="btn accent"
          disabled={loading || busy}
          onClick={() => check() && publish(h)}
        >
          Publish homepage
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
      <h3>Hero and town photography</h3>
      <div className="editor grid">
        {image("hero", "Panorama")}
        {image("town", "Town story photo")}
      </div>
      {(["headline", "description", "caption", "seo"] as const).map((key) => (
        <div className="editor grid" key={key}>
          {(["en", "bg"] as const).map((l) => (
            <label key={l}>
              {key} · {l.toUpperCase()}
              <textarea
                rows={2}
                value={h[key][l]}
                onChange={(e) =>
                  set({ ...h, [key]: { ...h[key], [l]: e.target.value } })
                }
              />
            </label>
          ))}
        </div>
      ))}
      <h3>Sections</h3>
      <div className="editor grid">
        {Object.entries(labels).map(([id, name]) => {
          const key = id as keyof typeof labels;
          return (
            <label key={id}>
              <input
                type="checkbox"
                checked={h.sections[key]}
                onChange={(e) =>
                  set({
                    ...h,
                    sections: { ...h.sections, [key]: e.target.checked },
                  })
                }
              />
              {name}
            </label>
          );
        })}
      </div>
      <h3>Featured categories</h3>
      <p>
        Choose categories in reading order. Edit category photos and line
        symbols in Categories. Add an optional illustration below for
        illustrated tiles.
      </p>
      <div className="editor grid">
        {h.tiles.map((id, i) => (
          <div key={i}>
            <label>
              {i + 1} ·{" "}
              {
                [
                  "Wide photo",
                  "Lime illustration",
                  "Sand illustration",
                  "Landscape photo",
                  "Pine illustration",
                  "Editorial photo",
                ][i]
              }
              <select
                value={id}
                onChange={(e) => {
                  const tiles = h.tiles.slice(),
                    j = tiles.indexOf(e.target.value);
                  if (j >= 0) tiles[j] = id;
                  tiles[i] = e.target.value;
                  set({ ...h, tiles });
                }}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.en}
                  </option>
                ))}
              </select>
            </label>
            {[1, 2, 4].includes(i) && image(id, "Illustration override")}
          </div>
        ))}
      </div>
      <h3>Editorial stories</h3>
      <p>
        Set homepage priority and expiry in Businesses. The first three active
        placements appear here in ascending order. Stories also appear on
        individual profiles. Upload public images only and credit the
        photographer in the caption when required.
      </p>
      <p>
        {businesses
          .filter((b) => b.featured != null)
          .sort((a, b) => a.featured! - b.featured!)
          .slice(0, 3)
          .map((b) => b.name)
          .join(" · ") || "No active placements"}
      </p>
      {!!selected && (
        <>
          <select
            aria-label="Story business"
            value={selected}
            onChange={(e) => select(e.target.value)}
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <div className="editor grid">
            {(["en", "bg"] as const).map((l) => (
              <label key={l}>
                Story · {l.toUpperCase()}
                <textarea
                  value={h.stories[selected]?.[l] || ""}
                  onChange={(e) =>
                    set({
                      ...h,
                      stories: {
                        ...h.stories,
                        [selected]: {
                          ...(h.stories[selected] || { en: "", bg: "" }),
                          [l]: e.target.value,
                        },
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
        </>
      )}
      <label>
        Curated service links · choose up to eight before popularity data is
        available
        <select
          multiple
          size={8}
          value={h.services}
          onChange={(e) =>
            set({
              ...h,
              services: Array.from(e.target.selectedOptions, (x) => x.value),
            })
          }
        >
          {data.categories
            .filter((x) => x.parent)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.en}
              </option>
            ))}
        </select>
      </label>
      {preview &&
        createPortal(
          <div
            className="homePreview"
            role="dialog"
            aria-modal="true"
            aria-label="Homepage preview"
          >
            <div className="previewTools">
              <button onClick={() => show(null)}>Back to editor</button>
              <button onClick={() => show(preview === "en" ? "bg" : "en")}>
                EN / BG
              </button>
            </div>
            <div inert>
              <header className="clear">
                <div className="bar wrap">
                  <Logo l={preview} />
                </div>
              </header>
              <Home
                d={{
                  ...data,
                  categories: localizeTaxonomy(data.categories),
                  businesses,
                  settings: { ...data.settings, home: h },
                }}
                l={preview}
                popular={popular}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
