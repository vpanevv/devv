export type Lang = "en" | "bg";
export type Item = {
  id: string;
  parent?: string;
  en: string;
  bg: string;
  intro_en: string;
  intro_bg: string;
  position: number;
  image: string;
  icon: number;
};
export const fields = [
  "categories",
  "service_areas",
  "services",
  "images",
  "languages",
  "opening_hours",
  "special_hours",
  "contacts",
  "attributes",
  "prices",
] as const;
export type Business = Record<(typeof fields)[number], string[]> & {
  id: string;
  name: string;
  slug: string;
  status: string;
  primary_location_id: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  logo_url: string;
  cover_image_url: string;
  google_maps_url: string;
  google_reviews_url: string;
  is_verified: boolean;
  last_verified_at: string | null;
  verification_source?: string;
  notes?: string;
  keywords: string;
  demo: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
  en: string;
  bg: string;
  featured: number | null;
  expires: string | null;
};
export type Settings = {
  home?: import("./city").HomeConfig;
  days: number;
  retention: number;
  consent: boolean;
  email: string;
  partners: string[];
  social: string[];
};
export type Data = {
  categories: Item[];
  locations: Item[];
  businesses: Business[];
  settings: Settings;
};
export const attributes = {
  weekend: ["Weekend availability", "През уикенда"],
  onsite: ["On-site service", "На адрес"],
  emergency: ["Emergency service", "Спешни услуги"],
  card: ["Card payments", "Плащане с карта"],
  invoice: ["Invoice available", "Издава фактури"],
};
export type Params = Record<string, string>;
export const events = [
  "business_impression",
  "business_profile_view",
  "phone_click",
  "whatsapp_click",
  "viber_click",
  "email_click",
  "website_click",
  "directions_click",
  "google_reviews_click",
  "category_view",
  "location_view",
  "search_performed",
  "search_no_results",
  "filter_applied",
];
export const sources = [
  "homepage",
  "category",
  "search",
  "location",
  "related",
  "direct",
  "featured",
];
export const localized = (s: string, l: Lang) =>
  s.split("|")[l === "bg" ? 1 : 0] || s.split("|")[0];
export const translator = (l: Lang) => (en: string, bg: string) =>
  l === "bg" ? bg : en;
