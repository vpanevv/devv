import { publicWhere, defaults, serviceId, servicePath } from "../lib/city";
import { homeSchema } from "../lib/validation";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { hours, match, words } from "../lib/search";
import type { Business } from "../lib/model";
test("Sofia overnight, split shifts, closures, missing information and summer time", () => {
  const b = {
    opening_hours: ["1:22:00-03:00", "2:10:00-12:00", "2:14:00-18:00"],
    special_hours: [],
  } as unknown as Business;
  assert.equal(hours(b, new Date("2025-01-06T23:00Z")), true);
  assert.equal(hours(b, new Date("2025-01-07T11:00Z")), false);
  assert.equal(hours(b, new Date("2025-07-01T11:00Z")), true);
  assert.equal(hours(b, new Date("2025-01-08T11:00Z")), null);
  b.special_hours = ["2025-01-07:closed"];
  assert.equal(hours(b, new Date("2025-01-06T23:00Z")), false);
});
test("transliteration and typos", () => {
  assert.ok(match(words("pochistvane"), "Почистване"));
  assert.ok(match(words("cleanng"), "Cleaning"));
});
test("fresh database, taxonomy, demo isolation and placement expiry", async () => {
  const db = new PGlite({ extensions: { pg_trgm } });
  try {
    for (const f of [
      "supabase/migrations/20261218201406_directory.sql",
      "supabase/migrations/20261218201423_taxonomy.sql",
    ])
      await db.exec(await readFile(f, "utf8"));
    const n = async (t: string) =>
      (await db.query<{ n: number }>("select count(*)::int n from " + t))
        .rows[0].n;
    assert.equal(await n("directory"), 0);
    assert.equal(await n("categories where parent is null"), 14);
    assert.equal(await n("categories where parent is not null"), 67);
    assert.equal(await n("locations"), 7);
    await db.exec(await readFile("scripts/demo.sql", "utf8"));
    assert.equal(await n("directory where demo"), 32);
    assert.equal(await n("directory where featured is not null"), 3);
    const seed = await readFile("scripts/razlog-demo.sql", "utf8");
    await db.exec(seed);
    await db.exec(seed);
    assert.equal(await n("directory where " + publicWhere(true)), 12);
    assert.equal(await n("directory where " + publicWhere(false)), 0);
    await db.exec(
      "insert into business_service_areas select id,'razlog',99 from businesses where slug='juniper-home'",
    );
    assert.equal(await n("directory where " + publicWhere(true)), 13);
    await db.exec(
      "update featured_placements set starts_at=now()-interval '2 days', ends_at=now()-interval '1 day'",
    );
    assert.equal(await n("directory where featured is not null"), 0);
    assert.equal(await n("directory where status='published'"), 36);
  } finally {
    await db.close();
  }
});
test("private schema blocks public access and limits application role", async () => {
  const db = new PGlite({ extensions: { pg_trgm } });
  try {
    await db.exec(
      "create schema if not exists extensions; create role visitor;",
    );
    for (const f of [
      "supabase/migrations/20261218201406_directory.sql",
      "supabase/migrations/20261218201423_taxonomy.sql",
      "supabase/migrations/20261218201428_runtime.sql",
    ])
      await db.exec(await readFile(f, "utf8"));
    await db.exec("set role visitor");
    await assert.rejects(db.query("select * from hub.directory"));
    await db.exec("reset role;set role pirinhub_app");
    assert.equal(
      (await db.query("select * from hub.locations")).rows.length,
      7,
    );
    await db.query("select * from hub.directory");
    await assert.rejects(db.query("delete from hub.admin_users"));
    await assert.rejects(db.query("delete from hub.admin_audit_logs"));
  } finally {
    await db.close();
  }
});

test("homepage config validates and localized category links round trip", () => {
  assert.ok(homeSchema.safeParse(defaults).success);
  assert.equal(
    homeSchema.safeParse({ ...defaults, hero: "javascript:alert(1)" }).success,
    false,
  );
  assert.equal(servicePath("bg", "cleaning"), "/bg/services/pochistvane");
  assert.equal(serviceId("veterinari"), "veterinarians");
});
