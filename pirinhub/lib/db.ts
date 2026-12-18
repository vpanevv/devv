import "server-only";
import { publicWhere, localizeTaxonomy } from "./city";
import postgres from "postgres";
import { cache } from "react";
import {
  fields,
  type Business,
  type Data,
  type Item,
  type Settings,
} from "./model";
import { readFile, mkdir } from "node:fs/promises";
export const preview =
  process.env.NODE_ENV === "development" && !process.env.DATABASE_URL;
export const site = new URL(
  process.env.SITE_URL ||
    (process.env.NETLIFY && process.env.URL) ||
    "http://localhost:3000",
).origin;
export type Query = <T = Record<string, string>>(
  sql: string,
  args?: unknown[],
) => Promise<T[]>;
type DB = {
  query: Query;
  transaction: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
};
const globalDB = globalThis as typeof globalThis & { pirin?: Promise<DB> };
async function connect(): Promise<DB> {
  if (preview) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { pg_trgm } = await import("@electric-sql/pglite/contrib/pg_trgm");
    await mkdir(".preview", { recursive: true });
    const db = new PGlite(".preview/db", { extensions: { pg_trgm } });
    if (
      !(await db.query("select 1 from pg_namespace where nspname='hub'")).rows
        .length
    ) {
      const files = await Promise.all(
        [
          "supabase/migrations/20261218201406_directory.sql",
          "supabase/migrations/20261218201423_taxonomy.sql",
          "scripts/demo.sql",
        ].map((f) => readFile(f, "utf8")),
      );
      await db.exec("begin;" + files.join("\n") + "commit;");
    }
    await db.exec("set search_path=hub,public,extensions");
    await db.exec(await readFile("scripts/razlog-demo.sql", "utf8"));
    return {
      query: async (s, a) => (await db.query(s, a)).rows as never,
      transaction: (fn) =>
        db.transaction((tx) =>
          fn(async (s, a) => (await tx.query(s, a)).rows as never),
        ),
    };
  }
  if (!process.env.DATABASE_URL)
    throw Error("Configure DATABASE_URL or run npm run dev for local preview");
  const sql = postgres(process.env.DATABASE_URL, {
    prepare: false,
    max: 4,
    ssl: process.env.DATABASE_CA
      ? {
          ca: process.env.DATABASE_CA.replace(/\\n/g, "\n"),
          rejectUnauthorized: true,
        }
      : "verify-full",
    idle_timeout: 20,
  });
  const wrap =
    (db: Pick<typeof sql, "unsafe">): Query =>
    async (s, a) =>
      Array.from(await db.unsafe(s, a as never)) as never;
  const transaction: DB["transaction"] = (fn) =>
    sql.begin(async (tx) => {
      await tx.unsafe("set local search_path=hub,public,extensions");
      return fn(wrap(tx));
    }) as never;
  return { query: (s, a) => transaction((q) => q(s, a)), transaction };
}
export const database = () => (globalDB.pirin ??= connect());
export const query: Query = async (s, a) => (await database()).query(s, a);
export const tax = (q: Query, t = "categories") =>
  q<Item>(
    `select c.*,e.name en,b.name bg,e.description intro_en,b.description intro_bg from ${t} c join ${t === "categories" ? "category" : "location"}_translations e on c.id=e.item and e.lang='en' join ${t === "categories" ? "category" : "location"}_translations b on c.id=b.item and b.lang='bg' order by c.position,c.id`,
  );
export const directory = cache(
  async (admin = false, term = ""): Promise<Data> =>
    (await database()).transaction(async (q) => {
      const categories = await tax(q),
        locations = await tax(q, "locations");
      const [{ data: settings }] = await q<{ data: Settings }>(
        "select data from site_settings",
      );
      const rows = await q<Business>(
        `select * from directory ${admin ? "" : "where " + publicWhere(preview)} order by ${term ? "(lower(name) % lower($1) or to_tsvector('simple',en||' '||bg) @@ plainto_tsquery('simple',$1)) desc," : ""}published_at desc nulls last, name`,
        term ? [term] : [],
      );
      const businesses: Business[] = JSON.parse(JSON.stringify(rows));
      for (const b of businesses) {
        for (const key of [
          "address",
          "keywords",
          "verification_source",
          "notes",
          "logo_url",
          "google_maps_url",
          "google_reviews_url",
        ] as const)
          b[key] ??= "";
        b.last_verified_at = b.last_verified_at?.slice(0, 10) || null;
        if (b.expires) b.expires = new Date(b.expires).toISOString();
        if (b.latitude != null) b.latitude = Number(b.latitude);
        if (b.longitude != null) b.longitude = Number(b.longitude);
      }
      if (!admin)
        for (const b of businesses) {
          delete b.notes;
          delete b.verification_source;
        }
      return {
        categories: admin ? categories : localizeTaxonomy(categories),
        locations: admin
          ? locations
          : locations.filter((x) => x.id === "razlog"),
        businesses,
        settings,
      };
    }),
);
export async function save(q: Query, b: Partial<Business>) {
  const cols = [
    "slug",
    "name",
    "primary_location_id",
    "status",
    "address",
    "latitude",
    "longitude",
    "logo_url",
    "google_maps_url",
    "google_reviews_url",
    "is_verified",
    "last_verified_at",
    "verification_source",
    "notes",
    "keywords",
  ] as const;
  const values = cols.map((k) => b[k] ?? null);
  const [{ id }] = await q(
    `insert into businesses(id,${cols},cover_image_url,published_at)
 values(coalesce($1::uuid,gen_random_uuid()),${cols.map((_, i) => "$" + (i + 2))},$17,case when $5::text='published' then now() end)
 on conflict(id) do update set ${cols.map((k) => k + "=excluded." + k)},cover_image_url=excluded.cover_image_url,published_at=coalesce(businesses.published_at,excluded.published_at) returning id`,
    [b.id || null, ...values, b.images?.[0] || ""],
  );
  for (const l of ["en", "bg"] as const)
    await q(
      "insert into business_translations values($1,$2,$3) on conflict(business_id,lang) do update set description=excluded.description",
      [id, l, b[l]],
    );
  for (const key of fields) {
    await q("delete from business_" + key + " where business_id=$1", [id]);
    await q(
      "insert into business_" +
        key +
        " select $1,value,ordinality from jsonb_array_elements_text($2::text::jsonb) with ordinality",
      [id, JSON.stringify(b[key] || [])],
    );
  }
  await q(
    "delete from featured_placements where business_id=$1 and placement_type='homepage' and not is_sponsored",
    [id],
  );
  if (b.featured != null)
    await q(
      "insert into featured_placements(business_id,display_priority,ends_at) values($1,$2,$3)",
      [id, b.featured, b.expires || null],
    );
  return id;
}

export const popularServices = async () =>
  (
    await query(
      "select service from search_events where service is not null group by service having count(*)>=20 order by count(*) desc limit 6",
    )
  ).map((r) => r.service);
