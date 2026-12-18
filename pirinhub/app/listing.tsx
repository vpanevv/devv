import { Gallery } from "./gallery";
import { Filters } from "./filters";
import { servicePath } from "@/lib/city";
import {
  type Data,
  type Lang,
  type Params,
  type Business,
  translator,
  attributes,
  localized,
} from "@/lib/model";
import { results, includesService } from "@/lib/search";
import { Card, Status, SearchData } from "./catalog";
import { Share, Report } from "./controls";
import { BadgeCheck, ArrowUpRight } from "lucide-react";
type Props = { d: Data; l: Lang };
export function Listing({
  d,
  l,
  p,
  source,
}: Props & { p: Params; source: string }) {
  const t = translator(l),
    base = "/" + l + "/businesses",
    list = results(d, p),
    group = d.categories.find((c) => c.id === (p.service || p.category)),
    parent = p.category;
  const all = d.businesses.filter((b) =>
    includesService(b, d.categories, group?.id || ""),
  );
  const choices: Record<string, [string, string[][]]> = {
    category: [
      t("Category", "Категория"),
      d.categories.filter((c) => !c.parent).map((c) => [c.id, c[l]]),
    ],
    service: [
      t("Service", "Услуга"),
      d.categories
        .filter((c) => c.parent && (!parent || c.parent === parent))
        .map((c) => [c.id, c[l]]),
    ],
    language: [
      t("Language", "Език"),
      Array.from(new Set(all.flatMap((b) => b.languages))).map((k) => [k, k]),
    ],
    sort: [
      t("Sort by relevance", "По съответствие"),
      [
        ["new", t("Recently added", "Най-нови")],
        ["name", t("Alphabetical", "По азбучен ред")],
        ["verified", t("Recently verified", "Скоро проверени")],
      ],
    ],
  };
  const flags: Params = {
    ...(all.some((b) => b.opening_hours.length || b.special_hours.length)
      ? { open: t("Open now", "Отворено сега") }
      : {}),
    english: t("English speaking", "Говорят английски"),
    ...Object.fromEntries(
      Object.entries(attributes)
        .filter(([k]) => all.some((b) => b.attributes.includes(k)))
        .map(([k, v]) => [k, t(v[0], v[1])]),
    ),
    ...(all.some((b) => b.is_verified)
      ? { verified: t("Verified information", "Проверена информация") }
      : {}),
  };
  return (
    <>
      <SearchData key={p.q} d={d} l={l} p={p} />
      <Filters l={l} p={p} choices={choices} flags={flags}>
        <h3 aria-live="polite">
          {list.length}{" "}
          {list.length === 1
            ? t("result", "резултат")
            : t("results", "резултата")}
        </h3>
        {list.length ? (
          <div className={"cards " + (p.view === "list" ? "list" : "")}>
            {list.map((b) => (
              <Card
                key={b.id}
                b={b}
                l={l}
                d={d}
                source={source}
                variant={p.view === "list" ? "compact" : "standard"}
              />
            ))}
          </div>
        ) : (
          <div className="empty">
            <p>
              {t(
                "No matching businesses in Razlog. Try a broader service or clear the filters.",
                "Няма съвпадения в Разлог. Потърси друга услуга или изчисти филтрите.",
              )}
            </p>
            <div className="chips">
              <a href={base}>{t("All businesses", "Всички бизнеси")}</a>
              <a href={"/" + l + "/categories"}>
                {t("All categories", "Всички категории")}
              </a>
            </div>
          </div>
        )}
      </Filters>
    </>
  );
}
export function Profile({
  d,
  l,
  b,
  source,
}: Props & { b: Business; source: string }) {
  const t = translator(l),
    city = t("Razlog", "Разлог"),
    cat = (id: string) => d.categories.find((c) => c.id === id)?.[l];
  const actions: Record<string, string[]> = {
    phone: [t("Call business", "Обади се"), "tel:"],
    whatsapp: ["WhatsApp", "https://wa.me/"],
    viber: ["Viber", "viber://chat?number="],
    email: [t("Email", "Имейл"), "mailto:"],
    website: [t("Visit website", "Уебсайт"), ""],
    directions: [t("Get directions", "Упътвания"), ""],
    google_reviews: [t("View reviews on Google", "Отзиви в Google"), ""],
    facebook: ["Facebook", ""],
    instagram: ["Instagram", ""],
  };
  const contacts = b.demo
    ? []
    : [
        ...[...b.contacts].sort(
          (a, b) =>
            Number(b.startsWith("phone:")) - Number(a.startsWith("phone:")),
        ),
        b.google_maps_url ? "directions:" + b.google_maps_url : "",
        b.google_reviews_url ? "google_reviews:" + b.google_reviews_url : "",
      ]
        .filter(Boolean)
        .map((s) => {
          const k = s.split(":")[0],
            v = s.slice(k.length + 1),
            a = actions[k];
          return (
            a && (
              <a
                key={s}
                className="btn"
                data-action={
                  (k === "instagram" || k === "facebook" ? "website" : k) +
                  "_click"
                }
                href={
                  a[1] +
                  (k === "whatsapp"
                    ? v.replace("+", "")
                    : k === "viber"
                      ? encodeURIComponent(v)
                      : v)
                }
              >
                {a[0]} <ArrowUpRight size={17} />
              </a>
            )
          );
        });
  const related = d.businesses
    .filter(
      (x) =>
        x.id !== b.id &&
        x.categories.some(
          (k) =>
            b.categories.includes(k) ||
            b.categories.some(
              (i) =>
                !!d.categories.find((c) => c.id === i)?.parent &&
                d.categories.find((c) => c.id === i)?.parent ===
                  d.categories.find((c) => c.id === k)?.parent,
            ),
        ),
    )
    .slice(0, 3);
  return (
    <>
      <Gallery
        images={b.images}
        name={b.name}
        l={l}
        icon={d.categories.find((c) => c.id === b.categories[0])?.icon}
      />
      <div className="profile" data-source={source} data-profile={b.id}>
        <div>
          <div className="identity">
            {b.logo_url && <img src={b.logo_url} alt="" />}
            <h1>{b.name}</h1>
          </div>
          {b.demo && (
            <b>
              {t(
                "Fictional demo · Contact disabled",
                "Примерна фирма · Контактите са изключени",
              )}
            </b>
          )}
          <div className="chips">
            {b.categories.map((k) => (
              <a key={k} href={servicePath(l, k)}>
                {cat(k)}
              </a>
            ))}
          </div>
          {b.is_verified && (
            <div className="links">
              <BadgeCheck />
              {t("Information verified", "Информацията е проверена")}{" "}
              {b.last_verified_at?.slice(0, 10)}
            </div>
          )}
          <p>{b[l]}</p>
          {d.settings.home?.stories[b.id]?.[l] && (
            <>
              <h3>{t("About the business", "За бизнеса")}</h3>
              <p>{d.settings.home.stories[b.id][l]}</p>
            </>
          )}
          <h3>{t("Location", "Местоположение")}</h3>
          {b.primary_location_id === "razlog"
            ? [b.address, city].filter(Boolean).join(", ")
            : t("Serves Razlog", "Обслужва Разлог")}
          <h3>{t("Services", "Услуги")}</h3>
          {[
            ...b.categories.map(cat),
            ...b.services.map((x) => localized(x, l)),
            ...Object.entries(attributes)
              .filter(([k]) => b.attributes.includes(k))
              .map(([, v]) => t(v[0], v[1])),
          ].join(" · ")}
          {!!b.prices.length && (
            <>
              <h3>{t("Prices", "Цени")}</h3>
              {b.prices.map((x) => (
                <p key={x}>{localized(x, l)}</p>
              ))}
            </>
          )}
          <h3>{t("Opening hours", "Работно време")}</h3>
          <Status b={b} l={l} />
          {[...b.opening_hours, ...b.special_hours].map((x) => {
            const i = x.indexOf(":"),
              k = x.slice(0, i);
            return (
              <div className="line" key={x}>
                {k.length === 1
                  ? new Intl.DateTimeFormat(l, {
                      weekday: "long",
                      timeZone: "UTC",
                    }).format(Date.UTC(2024, 0, +k))
                  : k}
                <span>
                  {x.slice(i + 1).replace("closed", t("Closed", "Затворено"))}
                </span>
              </div>
            );
          })}
          {!!b.languages.length && (
            <>
              <h3>{t("Languages", "Езици")}</h3>
              {b.languages.join(" · ")}
            </>
          )}
        </div>
        <aside>
          {b.logo_url && <img width="74" src={b.logo_url} alt="" />}
          <h3>{b.name}</h3>
          <Status b={b} l={l} />
          {!b.demo && b.contacts.find((x) => x.startsWith("phone:"))?.slice(6)}
          <div className="contact">{contacts}</div>
          <Share l={l} />
          <Report l={l} id={b.id} />
        </aside>
      </div>
      {!!related.length && (
        <>
          <h2>{t("Related businesses", "Подобни фирми")}</h2>
          <div className="cards">
            {related.map((x) => (
              <Card b={x} key={x.id} l={l} d={d} source="related" />
            ))}
          </div>
        </>
      )}
    </>
  );
}
