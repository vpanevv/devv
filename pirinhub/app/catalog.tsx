import { Cover } from "./fallback";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  BadgeCheck,
  Phone,
} from "lucide-react";
import {
  type Data,
  type Lang,
  type Business,
  type Item,
  translator,
} from "@/lib/model";
import { hours, includesService } from "@/lib/search";
import { defaults, countLabel, servicePath } from "@/lib/city";
import { SearchBox } from "./controls";
import { Marker, SymbolArt } from "./symbol";
type Props = { d: Data; l: Lang };
export function SearchData({
  d,
  l,
  ...props
}: Props & { hero?: boolean; p?: Record<string, string> }) {
  return (
    <SearchBox
      {...props}
      l={l}
      categories={d.categories}
      names={d.businesses.map(({ name, slug }) => ({ name, slug }))}
    />
  );
}
function Drawing({ c }: { c: Item }) {
  if (c.id !== "pets") return <SymbolArt icon={c.icon} />;
  return (
    <svg
      viewBox="0 0 220 165"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M75 162q6-23 4-52Q46 105 45 68L38 32Q39-1 75 38q18-8 43-2Q146 4 149 26l-2 49q0 26-30 37l4 14q24-9 43 14m-32 25-2-29M72 157q-46-5-50-42 17 20 52 16M46 63l19-20m61-2 17 21m-66 53q19 15 43-2M70 69l1 5m38-9 1 5m-18 17 1 8q-8 11-16 0m16 0q13 10 16-2" />
      <path fill="currentColor" d="M84 83q9-5 16-1l-8 7Z" />
      <circle cx="101" cy="127" r="6" />
      <path d="M173 35v19m-9-9h19m-1 35q4-14 8-1 13 0-5 11-16-9-9-12zM12 72l12 4m-5-16 10 7" />
    </svg>
  );
}
export function Categories({
  d,
  l,
  standalone = false,
}: Props & { standalone?: boolean }) {
  const t = translator(l),
    home = d.settings.home || defaults,
    items = d.categories.filter((c) => !c.parent);
  const count = (c: Item) =>
    countLabel(
      d.businesses.filter((b) => includesService(b, d.categories, c.id)).length,
      l,
    );
  const title = t("What do you need today?", "От какво имаш нужда днес?");
  const all = standalone || home.sections.all;
  return (
    <section className="wrap discover" id="explore">
      <div className="eyebrow">
        {t("Explore by category", "Разгледай по категории")}
      </div>
      <div className="sectionHead">
        {standalone ? <h1>{title}</h1> : <h2>{title}</h2>}
        {!standalone && (
          <a
            className="all"
            href={all ? "#categories" : "/" + l + "/categories"}
          >
            {t("All categories", "Всички категории")}
            <ArrowDown size={18} />
          </a>
        )}
      </div>
      {!standalone && home.sections.featured && (
        <div className="bento">
          {home.tiles.map((id, i) => {
            const c = items.find((c) => c.id === id);
            if (!c) return null;
            const illustration = home.art[id];
            return (
              <a key={id} href={servicePath(l, id)} className={"feature f" + i}>
                {[0, 3, 5].includes(i) ? (
                  <img src={c.image} alt="" loading="lazy" />
                ) : (
                  <div className="art">
                    {illustration ? (
                      <img loading="lazy" src={illustration} alt="" />
                    ) : (
                      <Drawing c={c} />
                    )}
                  </div>
                )}
                <div>
                  <h3>{c[l]}</h3>
                  <span>{count(c)}</span>
                </div>
                <i>
                  <ArrowUpRight />
                </i>
              </a>
            );
          })}
        </div>
      )}
      {all && (
        <div className="icons" id="categories">
          {items.map((c) => (
            <a key={c.id} href={servicePath(l, c.id)}>
              <SymbolArt icon={c.icon} />
              <strong>{c[l]}</strong>
              <small>{count(c)}</small>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
export function Status({ b, l }: { b: Business; l: Lang }) {
  const open = hours(b),
    t = translator(l);
  return (
    <span className={open ? "green" : ""}>
      {open == null
        ? t("Hours unavailable", "Липсва работно време")
        : open
          ? t("Open now", "Отворено")
          : t("Closed", "Затворено")}
    </span>
  );
}
export function Card({
  b,
  d,
  l,
  source,
  variant = "standard",
}: Props & {
  b: Business;
  source: string;
  variant?: "standard" | "editorial" | "compact" | "sponsored";
}) {
  const t = translator(l),
    href = "/" + l + "/business/" + b.slug + "?from=" + source,
    phone = b.contacts.find((x) => x.startsWith("phone:"))?.slice(6),
    category = d.categories.find((c) => c.id === b.categories[0]);
  const story = source === "featured" && d.settings.home?.stories[b.id]?.[l];
  return (
    <article
      className={"card " + variant}
      data-business={b.id}
      data-source={source}
    >
      <a className="photo" href={href}>
        <Cover src={b.cover_image_url} name={b.name} icon={category?.icon} />
        {(b.demo || variant === "sponsored") && (
          <small>
            {variant === "sponsored"
              ? t("Sponsored", "Спонсорирано")
              : t("Fictional demo", "Примерна фирма")}
          </small>
        )}
        {b.logo_url && <img className="badge" src={b.logo_url} alt="" />}
        <span className="sr-only">{b.name}</span>
      </a>
      <div className="copy">
        <small>
          {category?.[l]} ·{" "}
          {b.primary_location_id === "razlog"
            ? t("Razlog", "Разлог")
            : t("Serves Razlog", "Обслужва Разлог")}
        </small>
        <h3>
          <a href={href}>
            {b.name}
            <ArrowUpRight size={22} />
          </a>
          {b.is_verified && (
            <BadgeCheck
              aria-label={t("Verified information", "Проверена информация")}
            />
          )}
        </h3>
        <p>{story || b[l]}</p>
        <div className="meta">
          {hours(b) != null && <Status b={b} l={l} />}
          {b.languages.includes("EN") && (
            <span>{t("English speaking", "Говорят английски")}</span>
          )}
          {!b.demo && phone && (
            <a data-action="phone_click" href={"tel:" + phone}>
              <Phone size={15} />
              {t("Call", "Обади се")}
            </a>
          )}
        </div>
        {source === "featured" && (
          <a className="all" href={href}>
            {t("View business", "Виж бизнеса")}
            <ArrowRight size={17} />
          </a>
        )}
      </div>
    </article>
  );
}
export function Home({ d, l, popular }: Props & { popular: string[] }) {
  const t = translator(l),
    h = d.settings.home || defaults,
    s = h.sections;
  const featured = d.businesses
    .filter((b) => b.featured != null)
    .sort((a, b) => a.featured! - b.featured!)
    .slice(0, 3);
  const lines = h.headline[l].split("\n");
  return (
    <>
      <div className="hero">
        <div className="backdrop">
          <img fetchPriority="high" src={h.hero} alt="" />
        </div>
        <div className="wrap">
          <div className="eyebrow">
            <Marker />
            {t("Discover Razlog, Bulgaria", "Открий Разлог, България")}
          </div>
          <h1>
            {lines.map((text, i) => (
              <span key={i}>
                {i === lines.length - 1 ? (
                  <>
                    {text.replace(/\.$/, "")}
                    <em>.</em>
                  </>
                ) : (
                  text
                )}
                {i < lines.length - 1 ? " " : ""}
              </span>
            ))}
          </h1>
          <p>{h.description[l]}</p>
          <SearchData d={d} l={l} hero />
        </div>
        <div className="caption">
          <Marker />
          {h.caption[l]}
        </div>
      </div>
      {s.featured || s.all ? (
        <Categories d={d} l={l} />
      ) : (
        <div id="explore" className="wrap">
          <a className="all" href={"/" + l + "/categories"}>
            {t("All categories", "Всички категории")}
            <ArrowRight />
          </a>
        </div>
      )}
      {s.spotlight && featured.length > 0 && (
        <section className="wrap spotlight">
          <div className="eyebrow">
            {t("The people of Razlog", "Хората на Разлог")}
          </div>
          <h2>
            {t("Local people.", "Местни хора.")}
            <br />
            {t("Exceptional work.", "Истински истории.")}
          </h2>
          <div className="spot">
            {featured.map((b, i) => (
              <Card
                key={b.id}
                b={b}
                d={d}
                l={l}
                source="featured"
                variant={i ? "compact" : "editorial"}
              />
            ))}
          </div>
        </section>
      )}
      {s.town && (
        <section className="town">
          <div className="wrap">
            <div>
              <h2>{t("Rooted in Razlog.", "Създадено в Разлог.")}</h2>
              <p>
                {t(
                  "RazlogHub brings our local community closer together. Discover the people, businesses and services that make our town a wonderful place to live, work and visit.",
                  "RazlogHub събира на едно място хората, бизнесите и услугите, които правят Разлог специално място за живот, работа и туризъм.",
                )}
              </p>
              <a className="btn accent" href={"/" + l + "/about"}>
                {t("About RazlogHub", "За RazlogHub")}
                <ArrowUpRight size={18} />
              </a>
            </div>
            <img src={h.town} alt={t("Razlog", "Разлог")} loading="lazy" />
          </div>
        </section>
      )}
      {s.recent && !!d.businesses.length && (
        <section className="wrap new">
          <div className="sectionHead">
            <h2>{t("New in RazlogHub", "Ново в RazlogHub")}</h2>
            <a className="all" href={"/" + l + "/businesses?sort=new"}>
              {t("All businesses", "Всички бизнеси")}
              <ArrowRight size={18} />
            </a>
          </div>
          <div className="cards swipe">
            {d.businesses.slice(0, 3).map((b) => (
              <Card b={b} key={b.id} d={d} l={l} source="homepage" />
            ))}
          </div>
        </section>
      )}
      {s.services && (
        <section className="wrap useful">
          <h2>
            {popular.length
              ? t("Popular services", "Популярни услуги")
              : t("Useful right now", "Полезни услуги")}
          </h2>
          <div className="chips">
            {(popular.length ? popular : h.services).map((id) => {
              const c = d.categories.find((x) => x.id === id);
              return (
                c && (
                  <a key={id} href={servicePath(l, id)}>
                    {c[l]}
                    <ArrowUpRight size={17} />
                  </a>
                )
              );
            })}
          </div>
        </section>
      )}
      {s.partners && d.settings.partners.length > 0 && (
        <section className="wrap">
          <h2>{t("Partners", "Партньори")}</h2>
          {d.settings.partners.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </section>
      )}
    </>
  );
}
