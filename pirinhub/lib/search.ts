import { type Business, type Data, type Item, type Params } from "./model";
const translit = Object.fromEntries(
  [..."абвгдежзийклмнопрстуфхцчшщъьюя"].map((l, i) => [
    l,
    "a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sht a y yu ya".split(
      " ",
    )[i],
  ]),
);
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[а-я]/g, (c) => translit[c] || c)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const aliases: Params = {
  plumbers: "водопроводчик вик plumbing",
  veterinarians: "vet vets animal doctor ветеринар",
  dentists: "зъболекар dental dentist",
  cleaning: "apartment cleaners cleaner чистачка chistene pochistvane",
  "airport-transfers": "летище shuttle airport transfer",
  electricians: "ток електричар",
  "car-repair": "car services mechanic автосервиз",
  accountants: "accounting счетоводител",
  babysitters: "детегледачка childcare",
  hairdressers: "фризьор",

  razlog: "razlog",
};
export function includesService(b: Business, c: Item[], id: string) {
  return (
    !id ||
    b.categories.some(
      (k) => k === id || c.some((t) => t.id === k && t.parent === id),
    )
  );
}
export const serves = (b: Business, id: string) =>
  !id || b.service_areas.includes(id);
export function hours(b: Business, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const today = parts.year + "-" + parts.month + "-" + parts.day,
    time = parts.hour + ":" + parts.minute;
  const day = (offset: number) => {
    const d = new Date(Date.parse(today) - offset * 86400000),
      date = d.toISOString().slice(0, 10);
    const special = b.special_hours.filter((s) => s.startsWith(date + ":"));
    return (
      special.length
        ? special
        : b.opening_hours.filter((s) =>
            s.startsWith((d.getUTCDay() || 7) + ":"),
          )
    ).map((s) => s.slice(s.indexOf(":") + 1));
  };
  const current = day(0);
  if (current.includes("closed")) return false;
  if (
    day(1).some((s) => {
      const [a, z] = s.split("-");
      return a > z && time < z;
    })
  )
    return true;
  if (!current.length) return null;
  return current.some((s) => {
    const [a, z] = s.split("-");
    return time >= a && (a > z || time < z);
  });
}
function close(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
export const words = (s: string) =>
  normalize(s)
    .split(" ")
    .filter(
      (x) =>
        x &&
        ![
          "near",
          "in",
          "the",
          "v",
          "do",
          "na",
          "speaking",
          "around",
          "blizo",
        ].includes(x),
    );
export function match(tokens: string[], value: string) {
  const v = normalize(value);
  return tokens.every(
    (w) => v.includes(w) || v.split(" ").some((x) => close(w, x)),
  );
}
export const label = (c: Item) => [c.en, c.bg, aliases[c.id]].join(" ");
export function results(d: Data, p: Params) {
  const tokens = words((p.q || "").slice(0, 120)),
    c = d.categories;
  return d.businesses
    .filter((b) => {
      if (
        !includesService(b, c, p.category) ||
        !includesService(b, c, p.service) ||
        (p.open && hours(b) !== true) ||
        (p.verified && !b.is_verified) ||
        (p.english && !b.languages.includes("EN")) ||
        (p.language && !b.languages.includes(p.language))
      )
        return false;
      if (
        ["weekend", "onsite", "emergency", "card", "invoice"].some(
          (k) => p[k] && !b.attributes.includes(k),
        )
      )
        return false;
      if (!tokens.length) return true;
      if (
        tokens.some((w) => ["english", "angliyski"].includes(w)) &&
        !b.languages.includes("EN")
      )
        return false;
      return match(
        tokens,
        [
          b.name,
          b.en,
          b.bg,
          b.keywords,
          b.address,
          ...b.services,
          ...b.languages.map((l) =>
            l === "EN"
              ? "english английски en"
              : l === "BG"
                ? "bulgarian български bg"
                : l,
          ),
          ...c.filter((x) => includesService(b, c, x.id)).map(label),
          "Razlog Разлог",
        ].join(" "),
      );
    })
    .sort((a, b) =>
      p.sort === "name"
        ? a.name.localeCompare(b.name)
        : p.sort === "verified"
          ? (b.last_verified_at || "").localeCompare(a.last_verified_at || "")
          : p.sort === "new"
            ? 0
            : Number(match(tokens, b.name)) - Number(match(tokens, a.name)),
    );
}
