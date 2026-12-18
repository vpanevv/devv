import { defaults, serviceId, servicePath, intro } from "@/lib/city";
import { directory, preview, popularServices, site } from "@/lib/db";
import { translator, sources, type Params } from "@/lib/model";
import { results, match, words, label } from "@/lib/search";
import { Home, Categories } from "@/app/catalog";
import { Listing, Profile } from "@/app/listing";
import { Header, Logo, Switch, Report } from "@/app/controls";
import { Tracker } from "@/app/tracker";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
type Props = {
  params: Promise<{ lang: string; path?: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};
async function resolve(props: Props) {
  const { lang: l, path = [] } = await props.params;
  if (l !== "bg" && l !== "en") notFound();
  const t = translator(l),
    [page = "", slug] = path,
    id = page === "services" ? serviceId(slug) : slug;
  const q: Params = {};
  for (const [k, v] of Object.entries(await props.searchParams))
    if (
      typeof v === "string" &&
      v &&
      "q view category service language english weekend onsite emergency card invoice verified open sort from"
        .split(" ")
        .includes(k)
    )
      q[k] = v.slice(0, 120);
  const d = await directory(false, q.sort ? "" : q.q || ""),
    b =
      page === "business" ? d.businesses.find((x) => x.slug === id) : undefined,
    c = page === "services" ? d.categories.find((x) => x.id === id) : undefined,
    h = d.settings.home || defaults;
  const titles: Params = {
    "": h.headline[l].replace("\n", " "),
    businesses: t("Businesses in Razlog", "Бизнеси в Разлог"),
    categories: t("Categories", "Категории"),

    about: t("About RazlogHub", "За RazlogHub"),
    contact: t("Contact", "Контакти"),
    privacy: t("Privacy policy", "Поверителност"),
    terms: t("Terms of use", "Условия за ползване"),
  };
  if (page === "business" && b && path.length === 2) titles.business = b.name;
  else if (c && path.length === 2)
    titles.services = c[l] + t(" in Razlog", " в Разлог");
  else if (!Object.hasOwn(titles, page) || path.length > 1) notFound();
  const p = { ...q };
  delete p.from;
  if (page === "services" && c) {
    p[c.parent ? "service" : "category"] = c.id;
  }
  const listing = page === "services" || page === "businesses";
  const list = listing ? results(d, p) : [];
  const desc = b?.[l] || (c ? intro(c, l) : h.seo[l]);
  return {
    l: l as "en" | "bg",
    page,
    d,
    t,
    b,
    c,

    id,
    p,
    q,
    list,
    listing,
    desc,
    title: titles[page],
    tail: path.length ? "/" + path.join("/") : "",
  };
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { l, tail, title, desc, listing, list, q, b, c } = await resolve(props);
  const images = [new URL(c?.image || "/brand/share.jpg", site).href];
  if (b?.cover_image_url) images[0] = new URL(b.cover_image_url, site).href;
  return {
    title: title + " | RazlogHub",
    description: desc.slice(0, 180),
    alternates: {
      canonical: site + "/" + l + tail,
      languages: {
        en: site + (c ? servicePath("en", c.id) : "/en" + tail),
        bg: site + (c ? servicePath("bg", c.id) : "/bg" + tail),
      },
    },
    robots: {
      index:
        !preview &&
        (!listing || !!list.length) &&
        !Object.keys(q).some((k) => k !== "from"),
    },
    openGraph: { title, description: desc, images },
    twitter: { card: "summary_large_image", images },
  };
}
export default async function Page(props: Props) {
  const { l, page, d, t, b, c, id, p, q, list, listing, desc, title, tail } =
      await resolve(props),
    base = "/" + l,
    url =
      (c
        ? servicePath(l === "en" ? "bg" : "en", c.id)
        : (l === "en" ? "/bg" : "/en") + tail) +
      (Object.keys(q).length ? "?" + new URLSearchParams(q) : "");
  const source =
    page === "business" && sources.includes(q.from)
      ? q.from
      : page === "services"
        ? "category"
        : page === "businesses"
          ? "search"
          : page
            ? "direct"
            : "homepage";
  const popular = page ? [] : await popularServices();
  const topic = p.q
    ? d.categories
        .filter((x) => x.parent)
        .find((x) => {
          const tokens = words(p.q).filter(
            (w) =>
              !d.locations.some((loc) => words(label(loc)).includes(w)) &&
              !["english", "angliyski"].includes(w),
          );
          return tokens.length && match(tokens, label(x));
        })?.id
    : id;
  const structured =
    page === "business" && b
      ? {
          "@type": "LocalBusiness",
          name: b.name,
          description: b[l],
          areaServed: "Razlog",
          address:
            b.primary_location_id !== "razlog"
              ? undefined
              : {
                  "@type": "PostalAddress",
                  streetAddress: b.address,
                  addressLocality: d.locations.find(
                    (x) => x.id === b.primary_location_id,
                  )?.[l],
                  addressCountry: "BG",
                },
          image: b.images.map((s) => new URL(s, site).href),
        }
      : listing
        ? {
            "@type": "ItemList",
            itemListElement: list.map((x, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: site + base + "/business/" + x.slug,
            })),
          }
        : { "@type": "Organization", name: "RazlogHub", url: site };
  const links: Params = {
    categories: t("Categories", "Категории"),
    businesses: t("Businesses", "Бизнеси"),
    about: t("About", "За нас"),
    contact: t("Contact", "Контакти"),
    privacy: t("Privacy policy", "Поверителност"),
    terms: t("Terms of use", "Условия за ползване"),
  };
  const parent = d.categories.find((x) => x.id === c?.parent);
  return (
    <>
      <Header
        l={l}
        url={url}
        page={page}
        items={d.categories.filter((x) => !x.parent)}
      />
      <main>
        {!page ? (
          <Home d={d} l={l} popular={popular} />
        ) : page === "categories" ? (
          <Categories d={d} l={l} standalone />
        ) : (
          <section className="wrap inner">
            <nav className="crumb">
              <a href={base}>{t("Home", "Начало")}</a> /{" "}
              {page !== "businesses" && (
                <>
                  <a href={base + "/businesses"}>
                    {t("Businesses", "Бизнеси")}
                  </a>{" "}
                  /{" "}
                </>
              )}
              {parent && (
                <>
                  <a href={servicePath(l, parent.id)}>{parent[l]}</a> /{" "}
                </>
              )}
              {title}
            </nav>
            {!b && (
              <div className={c ? "serviceHeader" : ""}>
                <div>
                  <h1>{title}</h1>
                  {listing && <p>{desc}</p>}
                </div>
                {c && <img src={c.image} alt="" />}
              </div>
            )}
            {listing && (
              <>
                {c && !c.parent && (
                  <div className="chips">
                    {d.categories
                      .filter((x) => x.parent === id)
                      .map((x) => (
                        <a key={x.id} href={servicePath(l, x.id)}>
                          {x[l]}
                        </a>
                      ))}
                  </div>
                )}
                <Listing p={p} l={l} d={d} source={source} />
              </>
            )}
            {b && <Profile b={b} d={d} l={l} source={source} />}
            {page === "about" && (
              <div className="story">
                <img src="/p20.webp" alt={t("Razlog", "Разлог")} />
                <h2>{t("Built in Razlog", "Създадено в Разлог")}</h2>
                <p>
                  {t(
                    "RazlogHub is an independent local directory built in Razlog. Whether you need a locksmith or a mountain guide, you can search in English or Bulgarian and contact a local business directly.",
                    "RazlogHub е независим местен указател, създаден в Разлог. Независимо дали ви трябва ключар или планински водач, можете да търсите на български или английски и да се свържете директно с местна фирма.",
                  )}
                </p>
                <h2>
                  {t("Supporting local work", "В подкрепа на местния бизнес")}
                </h2>
                <p>
                  {t(
                    "We help small businesses reach neighbours and international visitors. Our team maintains the directory and reviews corrections. We welcome collaboration with local organisations.",
                    "Помагаме на малките фирми да достигнат до съседите си и до гости от чужбина. Екипът ни поддържа указателя и разглежда сигналите за неточности. Отворени сме за сътрудничество с местни организации.",
                  )}
                </p>
                {d.settings.home?.sections.partners &&
                  d.settings.partners.map((x) => <p key={x}>{x}</p>)}
                <a className="btn" href={base + "/contact"}>
                  {links.contact}
                </a>
              </div>
            )}
            {page === "privacy" && (
              <p>
                {t(
                  "We store language preferences and recent searches on your device. Directory statistics count visits, service topics and clicks without saving raw search phrases. Reports go to the directory team. Please leave personal details out of reports. Analytics retention in days",
                  "Езикът и последните търсения се пазят на устройството ви. Статистиката отчита посещения, услуги и кликвания без текста на търсенията. Сигналите се разглеждат от екипа. Не включвайте лични данни. Срок за съхранение на статистиката в дни",
                )}{" "}
                – {d.settings.retention}.
              </p>
            )}
            {page === "terms" && (
              <p>
                {t(
                  "Access is free. Check hours, prices and availability with providers before travelling. Arrangements are made directly with each business.",
                  "Достъпът е безплатен. Проверете работното време, цените и наличността преди посещение. Договаряте услугите директно с фирмата.",
                )}
              </p>
            )}
            {page === "contact" && (
              <>
                {d.settings.email && (
                  <a href={"mailto:" + d.settings.email}>{d.settings.email}</a>
                )}
                <Report l={l} />
              </>
            )}
          </section>
        )}
      </main>
      <footer>
        <div className="wrap">
          <div>
            <Logo l={l} />
            <p>{(d.settings.home || defaults).seo[l]}</p>
          </div>
          <div>
            {Object.entries(links).map(([k, v]) => (
              <a key={k} href={base + "/" + k}>
                {v}
              </a>
            ))}
          </div>
          <div>
            <Switch url={url} l={l} />
            <Report l={l} />
            {d.settings.social.map((s) => (
              <a key={s} href={s}>
                {new URL(s).hostname}
              </a>
            ))}
            <a href="/razlog-credits.txt">{t("Photography", "Снимки")}</a>
          </div>
          <div className="closing" aria-hidden="true">
            RazlogHub<span>.</span>
          </div>
          <small>
            {t(
              "Designed and built in Razlog, Bulgaria.",
              "Създадено с любов в Разлог.",
            )}
          </small>
        </div>
      </footer>
      {!preview && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              ...structured,
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Tracker
        consent={d.settings.consent}
        l={l}
        source={source}
        topic={topic}
        count={list.length}
        filters={Object.keys(q).some((k) => k !== "q" && k !== "from")}
        term={p.q}
      />
    </>
  );
}
