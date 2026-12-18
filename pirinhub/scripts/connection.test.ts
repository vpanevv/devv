import test from "node:test";
import assert from "node:assert/strict";
import { databaseUrl } from "../lib/connection";

const ref = "rgiiqngvmcgnrmnmckqi";
const direct = `postgresql://pirinhub_app:test%40pw@db.${ref}.supabase.co:5432/postgres`;
test("Netlify routes the original RazlogHub URL through the transaction pooler", () => {
  const pooled = databaseUrl(direct, true);
  assert.equal(
    pooled,
    `postgresql://pirinhub_app.${ref}:test%40pw@aws-0-eu-central-1.pooler.supabase.com:6543/postgres`,
  );
  assert.equal(databaseUrl(pooled, true), pooled);
  assert.equal(databaseUrl(direct, false), direct);
});
test("other roles and projects keep their configured endpoints", () => {
  for (const url of [
    direct.replace(ref, "other"),
    direct.replace("pirinhub_app", "postgres"),
  ])
    assert.equal(databaseUrl(url, true), url);
});
