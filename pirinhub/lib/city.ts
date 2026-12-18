import { localIntro } from "./descriptions";
import { bgSlugs } from "./slugs";
import type { Business, Item, Lang } from "./model";
import type { z } from "zod";
import type { homeSchema } from "./validation";
export type HomeConfig = z.infer<typeof homeSchema>;
export const defaults: HomeConfig = {
  hero: "/razlog.webp",
  town: "/p15.webp",
  caption: { en: "Razlog, Bulgaria", bg: "Разлог, България" },
  headline: {
    en: "Everything Razlog.\nIn one place.",
    bg: "Цял Разлог.\nНа едно място.",
  },
  description: {
    en: "Find the people, places and services that make Razlog feel like home.",
    bg: "Открий местни бизнеси, професионалисти и услуги в сърцето на Разлог.",
  },
  seo: {
    en: "Discover local businesses, trusted professionals and everyday services in the heart of Razlog.",
    bg: "Открий местни бизнеси, професионалисти и услуги в сърцето на Разлог.",
  },
  tiles: [
    "home-property",
    "pets",
    "healthcare",
    "automotive",
    "repairs-maintenance",
    "beauty-wellness",
  ],
  services: [
    "pharmacies",
    "veterinarians",
    "roadside-assistance",
    "locksmiths",
    "doctors",
  ],
  sections: {
    featured: true,
    all: true,
    spotlight: true,
    town: true,
    recent: true,
    services: true,
    partners: false,
  },
  stories: {},
  art: {},
};
export const publicWhere = (preview: boolean) =>
  "status='published' and (primary_location_id='razlog' or 'razlog'=any(service_areas))" +
  (preview ? "" : " and demo=false");
export const inTown = (b: Business) =>
  b.status === "published" &&
  (b.primary_location_id === "razlog" || b.service_areas.includes("razlog"));
export const servicePath = (l: Lang, id: string) =>
  "/" +
  l +
  "/services/" +
  (l === "bg" && Object.hasOwn(bgSlugs, id) ? bgSlugs[id] : id);
export const serviceId = (id: string) =>
  Object.keys(bgSlugs).find((k) => bgSlugs[k] === id) || id;
export const intro = (c: Item, l: Lang) =>
  l === "en" ? c.intro_en : c.intro_bg;
export function localizeTaxonomy(items: Item[]) {
  return items.map(localIntro);
}
export const quick = [
  "cleaning",
  "veterinarians",
  "dentists",
  "car-repair",
  "plumbers",
];
export function countLabel(n: number, l: Lang) {
  return (
    n +
    " " +
    (l === "en"
      ? n === 1
        ? "business"
        : "businesses"
      : n === 1
        ? "бизнес"
        : "бизнеса")
  );
}
