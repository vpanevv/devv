"use client";
import { useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronDown,
  Globe2,
  Menu,
  X,
  Share2,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Link2,
  Clock3,
} from "lucide-react";
import { type Item, type Lang, type Params, translator } from "@/lib/model";
import { words, label, match, normalize } from "@/lib/search";
import { intro, servicePath, quick } from "@/lib/city";
import { SymbolArt } from "./symbol";
import { createTranslator } from "next-intl";
export function Logo({ l }: { l: Lang }) {
  return (
    <a className="brand" href={"/" + l}>
      <svg viewBox="0 0 42 46" width="41" height="45" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M4 42V18A16 16 0 1 1 30 30L41 42H29L17 27Q16 25 20 25a7 7 0 1 0-7-7v15ZM17 18a3 3 0 1 0 6 0 3 3 0 0 0-6 0"
        />
      </svg>
      <span>
        Razlog<b>Hub</b>
      </span>
    </a>
  );
}
export function Switch({ l, url }: { l: Lang; url: string }) {
  return (
    <a
      className="switch"
      aria-label={
        l === "en"
          ? "EN / BG · Switch to Bulgarian"
          : "EN / BG · Превключи на английски"
      }
      href={url}
      onClick={() => {
        document.cookie =
          "lang=" +
          (l === "en" ? "bg" : "en") +
          "; Path=/; Max-Age=31536000; SameSite=Lax";
      }}
    >
      <Globe2 size={18} />
      <span className={l === "en" ? "current" : ""}>EN</span>
      <i>/</i>
      <span className={l === "bg" ? "current" : ""}>BG</span>
    </a>
  );
}
export function Header({
  l,
  url,
  page,
  items,
}: {
  l: Lang;
  url: string;
  page: string;
  items: Item[];
}) {
  const [solid, set] = useState(false),
    [shortcut, toggle] = useState(false),
    [menu, open] = useState(false),
    [mega, expand] = useState(false);
  const head = useRef<HTMLElement>(null);
  const t = createTranslator({
    locale: l,
    messages:
      l === "en"
        ? {
            explore: "Explore",
            businesses: "Businesses",
            categories: "Categories",
            about: "About",
            search: "Search",
            menu: "Menu",
          }
        : {
            explore: "Разгледай",
            businesses: "Бизнеси",
            categories: "Категории",
            about: "За нас",
            search: "Търсене",
            menu: "Меню",
          },
  });
  useEffect(() => {
    const on = () => {
      set(scrollY > 36);
      const bar = document.querySelector(".hero .search");
      toggle(!bar || bar.getBoundingClientRect().bottom < 70);
    };
    const close = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) {
        open(false);
        expand(false);
      }
    };
    on();
    window.addEventListener("scroll", on);
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      window.removeEventListener("scroll", on);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [page]);
  return (
    <header
      ref={head}
      className={!page && !solid && !menu && !mega ? "clear" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          expand(false);
          open(false);
        }
      }}
    >
      <div className="wrap bar">
        <Logo l={l} />
        <nav className={menu ? "show" : ""}>
          <a
            aria-current={!page ? "page" : undefined}
            href={"/" + l + "#explore"}
            onClick={() => {
              open(false);
              expand(false);
            }}
          >
            {t("explore")}
          </a>
          <button aria-expanded={mega} onClick={() => expand(!mega)}>
            {t("categories")}
            <ChevronDown size={15} />
          </button>
          {mega && (
            <div className="mega">
              <div className="wrap">
                <a className="all" href={"/" + l + "/categories"}>
                  {translator(l)("All categories", "Всички категории")}
                  <ArrowRight size={17} />
                </a>
                <div className="menuGrid">
                  {items.map((c) => (
                    <a href={servicePath(l, c.id)} key={c.id}>
                      <SymbolArt icon={c.icon} />
                      <div>
                        <strong>{c[l]}</strong>
                        <small>
                          {intro(c, l).split(", ").slice(0, 2).join(" · ")}
                        </small>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
          {(["businesses", "about"] as const).map((k) => (
            <a
              key={k}
              aria-current={page === k ? "page" : undefined}
              href={"/" + l + "/" + k}
            >
              {t(k)}
            </a>
          ))}
        </nav>
        <div className="actions">
          {shortcut && (
            <button
              aria-label={t("search")}
              className="shortcut"
              onClick={() => {
                const input =
                  document.querySelector<HTMLInputElement>("#service");
                if (input) {
                  input.scrollIntoView({ block: "center" });
                  input.focus({ preventScroll: true });
                } else
                  window.location.assign(
                    new URL("/" + l + "/businesses#service", location.origin),
                  );
              }}
            >
              <Search size={20} />
            </button>
          )}
          <Switch l={l} url={url} />
          <button
            className="mobile"
            onClick={() => {
              open(!menu);
              expand(false);
            }}
            aria-expanded={menu}
            aria-label={t("menu")}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
type SearchProps = {
  l: Lang;
  categories: Item[];
  names: { name: string; slug: string }[];
  p?: Params;
  hero?: boolean;
};
export function SearchBox({
  l,
  categories,
  names,
  p = {},
  hero = false,
}: SearchProps) {
  const t = translator(l),
    [q, set] = useState(p.q || ""),
    [focus, show] = useState(false),
    [idx, choose] = useState(-1),
    [recent, remember] = useState<string[]>([]),
    [mobile, full] = useState(false);
  const ref = useRef<HTMLInputElement>(null),
    root = useRef<HTMLFormElement>(null);
  const base = "/" + l + "/",
    tokens = words(q).filter((w) => w !== "razlog"),
    searchTitle = t(
      "What are you looking for in Razlog?",
      "Какво търсиш в Разлог?",
    );
  const matches = categories
    .filter((c) => match(tokens, label(c)))
    .sort(
      (a, b) =>
        Number(normalize(b[l]).startsWith(normalize(q))) -
        Number(normalize(a[l]).startsWith(normalize(q))),
    );
  const suggested = quick.flatMap((id) =>
    categories.filter((c) => c.id === id),
  );
  const options = [
    ...(!q
      ? recent.map((name) => ({
          name,
          group: t("Recent searches", "Последни търсения"),
          href: base + "businesses?q=" + encodeURIComponent(name),
          recent: true,
        }))
      : []),
    ...(q ? matches.filter((c) => c.parent).slice(0, 4) : suggested).map(
      (c) => ({
        name: c[l],
        group: q
          ? t("Services", "Услуги")
          : t("Suggested services", "Предложения"),
        href: servicePath(l, c.id),
        recent: false,
      }),
    ),
    ...names
      .filter((b) => match(tokens, b.name))
      .slice(0, 3)
      .map((b) => ({
        name: b.name,
        group: t("Businesses", "Бизнеси"),
        href: base + "business/" + b.slug + "?from=search",
        recent: false,
      })),
    ...matches
      .filter((c) => !c.parent)
      .slice(0, 3)
      .map((c) => ({
        name: c[l],
        group: t("Categories", "Категории"),
        href: servicePath(l, c.id),
        recent: false,
      })),
  ];
  function close() {
    show(false);
    full(false);
    choose(-1);
    ref.current?.blur();
  }
  useEffect(() => {
    if (location.hash === "#service") ref.current?.focus();
  }, []);
  useEffect(() => {
    if (!mobile) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.body.style.overflow = old;
    };
  }, [mobile]);
  useEffect(() => {
    if (idx >= 0)
      document
        .getElementById("opt" + idx)
        ?.scrollIntoView({ block: "nearest" });
  }, [idx]);
  function save() {
    try {
      if (q.trim())
        localStorage.setItem(
          "recent",
          JSON.stringify([...new Set([q.trim(), ...recent])].slice(0, 3)),
        );
    } catch {}
  }
  return (
    <>
      <form
        ref={root}
        action={base + "businesses"}
        className={"search" + (mobile ? " full" : "")}
        role="search"
        onBlur={(e) => {
          if (!root.current?.contains(e.relatedTarget)) close();
        }}
        onSubmit={(e) => {
          save();
          if (focus && options[idx]) {
            e.preventDefault();
            location.href = options[idx].href;
          }
        }}
      >
        {Object.entries(p)
          .filter(([k, v]) => v && k !== "q")
          .map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        {mobile ? (
          <button type="button" aria-label={t("Back", "Назад")} onClick={close}>
            <ArrowLeft />
          </button>
        ) : (
          <Search strokeWidth={1.8} size={26} />
        )}
        <input
          ref={ref}
          id="service"
          type="search"
          name="q"
          maxLength={120}
          autoComplete="off"
          placeholder={searchTitle}
          aria-label={searchTitle}
          role="combobox"
          aria-controls={focus ? "suggest" : undefined}
          aria-expanded={focus}
          aria-activedescendant={focus && idx >= 0 ? "opt" + idx : undefined}
          value={q}
          onChange={(e) => {
            set(e.target.value);
            show(true);
            choose(-1);
          }}
          onFocus={() => {
            try {
              remember(
                JSON.parse(localStorage.getItem("recent") || "[]")
                  .filter((s: unknown) => typeof s === "string")
                  .slice(0, 3),
              );
            } catch {}
            show(true);
            full(matchMedia("(max-width:700px)").matches);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            }
            if (options.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
              e.preventDefault();
              show(true);
              choose(
                (idx +
                  (e.key === "ArrowDown" ? 1 : idx === -1 ? 0 : -1) +
                  options.length) %
                  options.length,
              );
            }
          }}
        />
        <button className="go" aria-label={t("Search", "Търси")}>
          <span>{t("Search", "Търси")}</span>
          <ArrowRight size={21} />
        </button>
        {focus && (
          <div
            className="suggest"
            id="suggest"
            role="listbox"
            aria-label={t("Suggestions", "Предложения")}
          >
            {!options.length && (
              <p>
                {t(
                  "No suggestions. Press Search to check all descriptions.",
                  "Няма предложения. Натисни „Търси“ за проверка в описанията.",
                )}
              </p>
            )}
            {options.map((o, i) => (
              <div key={o.href}>
                {options[i - 1]?.group !== o.group && <small>{o.group}</small>}
                <a
                  role="option"
                  aria-selected={i === idx}
                  id={"opt" + i}
                  href={o.href}
                  onClick={save}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  {o.recent && <Clock3 size={15} />}
                  {o.name}
                  <ArrowUpRight size={17} />
                </a>
              </div>
            ))}
          </div>
        )}
      </form>
      {hero && (
        <div className="popular">
          {suggested.map((c, i) => (
            <a key={c.id} href={servicePath(l, c.id)}>
              {l === "en"
                ? [
                    "Cleaning",
                    "Veterinarians",
                    "Dentists",
                    "Car services",
                    "Plumbers",
                  ][i]
                : c.bg}
            </a>
          ))}
        </div>
      )}
    </>
  );
}
export function Share({ l }: { l: Lang }) {
  const [ok, set] = useState(false),
    t = translator(l);
  async function share(copy: boolean) {
    const url = location.origin + location.pathname;
    if (!copy && navigator.share)
      await navigator.share({ url }).catch(() => {});
    else {
      try {
        await navigator.clipboard.writeText(url);
        set(true);
      } catch {
        window.prompt(t("Copy link", "Копирай връзката"), url);
      }
    }
  }
  return (
    <div className="share">
      <button onClick={() => share(false)}>
        <Share2 size={16} />
        {t("Share", "Сподели")}
      </button>
      <button onClick={() => share(true)}>
        <Link2 size={16} />
        {ok ? t("Copied", "Копирано") : t("Copy link", "Копирай линк")}
      </button>
    </div>
  );
}
export function Report({ l, id }: { l: Lang; id?: string }) {
  const t = translator(l),
    [msg, set] = useState("");
  return (
    <details>
      <summary>
        {t("Report incorrect information", "Сигнал за неточност")}
      </summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const res = await fetch("/api/report", {
            method: "POST",
            body: JSON.stringify({
              id,
              message: new FormData(f).get("message"),
            }),
          }).catch(() => null);
          set(
            res?.ok
              ? t("Thank you. Report received.", "Благодарим за сигнала.")
              : t("Please try again later.", "Опитайте отново по-късно."),
          );
          if (res?.ok) f.reset();
        }}
      >
        <textarea
          required
          name="message"
          minLength={5}
          maxLength={1000}
          aria-label={t("Details", "Подробности")}
          placeholder={t("Describe the correction", "Опишете неточността")}
        />
        <button className="btn">{t("Send", "Изпрати")}</button>
        <p role="status">{msg}</p>
      </form>
    </details>
  );
}
