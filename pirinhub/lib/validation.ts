import { z } from "zod";
import { attributes } from "./model";
const slug = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "Use lowercase letters, digits and hyphens",
  )
  .max(100);
const web = z.url({ protocol: /^https$/ });
const image = z.union([
  web,
  z.string().regex(/^\/(?:[ps]\d+|api\/media\?id=[a-f0-9-]+)\.webp$/),
]);
const str = z.string().trim().max(4000);
const line = z.string().trim().min(1).max(500);
const date = z.iso.date();
const interval =
  "(?:closed|(?:[01]\\d|2[0-3]):[0-5]\\d-(?:[01]\\d|2[0-3]):[0-5]\\d)";
const contact = line.refine((x) => {
  const k = x.split(":")[0],
    v = x.slice(k.length + 1);
  return ["phone", "viber", "whatsapp"].includes(k)
    ? /^\+[1-9]\d{6,14}$/.test(v)
    : k === "email"
      ? z.email().safeParse(v).success
      : ["instagram", "facebook", "website"].includes(k) &&
        web.safeParse(v).success;
}, "Use phone:+countrycode…, email:name@domain or website:https://…");
export const business = z
  .object({
    id: z.uuid().optional(),
    slug,
    name: line,
    status: z.enum(["draft", "published", "archived"]),
    primary_location_id: slug,
    address: str,
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    logo_url: image.or(z.literal("")),
    google_maps_url: web.or(z.literal("")),
    google_reviews_url: web.or(z.literal("")),
    is_verified: z.boolean(),
    last_verified_at: date.nullable(),
    verification_source: str,
    notes: str,
    keywords: str,
    en: str.min(1),
    bg: str.min(1),
    featured: z.number().int().min(0).nullable(),
    expires: z.iso.datetime({ offset: true }).nullable(),
    categories: z.array(slug).min(1),
    service_areas: z.array(slug),
    languages: z.array(z.string().regex(/^[A-Z]{2}$/)),
    services: z.array(line),
    images: z.array(image).max(20),
    prices: z.array(line),
    contacts: z.array(contact),
    attributes: z.array(z.enum(Object.keys(attributes))),
    opening_hours: z.array(line.regex(new RegExp("^[1-7]:" + interval + "$"))),
    special_hours: z.array(
      line.refine(
        (s) =>
          date.safeParse(s.slice(0, 10)).success &&
          new RegExp("^:" + interval + "$").test(s.slice(10)),
      ),
    ),
  })
  .refine(
    (b) =>
      !b.is_verified ||
      (!!b.last_verified_at &&
        b.last_verified_at <= new Date().toISOString().slice(0, 10) &&
        !!b.verification_source),
    "Verification needs a past or current date and a source",
  )
  .refine(
    (b) =>
      b.featured === null || !b.expires || Date.parse(b.expires) > Date.now(),
    "Choose a future expiry or remove the placement",
  );
export const item = z.object({
  id: slug,
  parent: slug.nullish(),
  en: line,
  bg: line,
  intro_en: str,
  intro_bg: str,
  image,
  position: z.number().int(),
  icon: z.number().int().min(0).max(13),
});
export const settings = z.object({
  days: z.number().int().positive(),
  retention: z.number().int().min(1).max(730),
  consent: z.boolean(),
  email: z.email().or(z.literal("")),
  partners: z.array(line),
  social: z.array(web),
});

const bilingual = z.object({ en: str.min(1), bg: str.min(1) });
const asset = image.or(z.literal("/razlog.webp"));
const unique = (ids: string[]) => new Set(ids).size === ids.length;
export const homeSchema = z.object({
  hero: asset,
  town: asset,
  caption: bilingual,
  headline: bilingual,
  description: bilingual,
  seo: bilingual,
  tiles: z
    .array(slug)
    .length(6)
    .refine(unique, "Choose six distinct categories"),
  services: z
    .array(slug)
    .min(1)
    .max(8)
    .refine(unique, "Choose different services"),
  sections: z.object({
    featured: z.boolean(),
    all: z.boolean(),
    spotlight: z.boolean(),
    town: z.boolean(),
    recent: z.boolean(),
    services: z.boolean(),
    partners: z.boolean(),
  }),
  stories: z.record(z.uuid(), z.object({ en: str, bg: str })),
  art: z.record(slug, asset),
});
