import postgres from "postgres";

// Support the original direct URL already imported into Netlify. Pooler hosts
// are assigned per project, so never guess the host for another installation.
export function databaseUrl(raw: string, netlify: boolean) {
  if (!netlify) return raw;
  const url = new URL(raw);
  const project = "rgiiqngvmcgnrmnmckqi";
  if (
    url.hostname !== `db.${project}.supabase.co` ||
    url.username !== "pirinhub_app" ||
    (url.port && url.port !== "5432")
  )
    return raw;
  url.hostname = "aws-0-eu-central-1.pooler.supabase.com";
  url.port = "6543";
  url.username += "." + project;
  return url.href;
}

export function openDatabase() {
  const { DATABASE_URL, DATABASE_CA } = process.env;
  const netlify =
    process.env.RAZLOG_NETLIFY_BUILD === "1" || process.env.NETLIFY === "true";
  if (!DATABASE_URL)
    throw Error("Configure DATABASE_URL or run npm run dev for local preview");
  return postgres(databaseUrl(DATABASE_URL, netlify), {
    prepare: false,
    max: netlify ? 2 : 4,
    connect_timeout: 10,
    idle_timeout: 20,
    ssl: DATABASE_CA
      ? { ca: DATABASE_CA.replace(/\\n/g, "\n"), rejectUnauthorized: true }
      : "verify-full",
  });
}
