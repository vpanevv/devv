import { NextRequest } from "next/server";
import { z } from "zod";
import { createHash, randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { database, preview, query, site } from "@/lib/db";
import { publicWhere } from "@/lib/city";
import { homeSchema } from "@/lib/validation";
import { save } from "@/lib/db";
import { user, login, logout, uploadBucket } from "@/lib/auth";
import { events, sources } from "@/lib/model";
import { business, item, settings } from "@/lib/validation";
type Context = { params: Promise<{ action: string }> };
const reply = (error = "", status = 200) =>
  Response.json({ error }, { status });
export async function GET(req: NextRequest, { params }: Context) {
  const id = req.nextUrl.searchParams.get("id");
  if (
    preview &&
    (await params).action === "media" &&
    id &&
    /^[a-f0-9-]{36}\.webp$/.test(id)
  ) {
    const data = await readFile(".preview/" + id).catch(() => null);
    if (data)
      return new Response(new Uint8Array(data), {
        headers: { "content-type": "image/webp" },
      });
  }
  return reply("Missing", 404);
}
export async function POST(req: NextRequest, { params }: Context) {
  const { action } = await params;
  const origin = req.headers.get("origin");
  if (
    !origin ||
    (preview
      ? !["http://127.0.0.1:3000", "http://localhost:3000"].includes(origin)
      : origin !== new URL(site).origin)
  )
    return reply("Origin denied", 403);
  const size = Number(req.headers.get("content-length"));
  if (
    !size ||
    size >
      (action === "upload"
        ? 4000000
        : action === "import"
          ? 3000000
          : action === "event"
            ? 2000
            : 100000)
  )
    return reply("Invalid request size", 413);
  const token = createHash("sha256")
    .update(
      [
        (process.env.RAZLOG_NETLIFY_BUILD === "1" ||
        process.env.NETLIFY === "true"
          ? req.headers.get("x-nf-client-connection-ip")
          : req.headers.get("x-vercel-forwarded-for")) || "local",
        action,
        Math.floor(Date.now() / 60000),
      ].join(":"),
    )
    .digest("hex");
  try {
    const [rate] = await query(
      "insert into limits(token,expires) values($1,now()+interval '2 minutes') on conflict(token) do update set hits=limits.hits+1 returning hits",
      [token],
    );
    if (+rate.hits > (action === "login" || action === "report" ? 8 : 240))
      return reply("Too many requests", 429);
    if (Math.random() < 0.05)
      await query("delete from limits where expires<now()");
    if (action === "event") {
      const e = z
        .object({
          kind: z.enum(events),
          source: z.enum(sources),
          business_id: z.uuid().optional(),
          topic: z
            .string()
            .regex(/^[a-z0-9-]{1,100}$/)
            .optional(),
          count: z.number().int().nonnegative().optional(),
          consent: z.boolean(),
        })
        .parse(await req.json());
      if (
        !e.consent &&
        (
          await query(
            "select 1 from site_settings where (data->>'consent')::boolean",
          )
        ).length
      )
        return reply("Consent required", 403);
      if (
        e.business_id &&
        !(
          await query(
            "select 1 from directory where " +
              publicWhere(preview) +
              " and id=$1",
            [e.business_id],
          )
        ).length
      )
        return reply("Invalid business", 400);
      if (
        (e.kind.endsWith("_click") || e.kind.startsWith("business_")) &&
        !e.business_id
      )
        return reply("Missing business", 400);
      const topic =
        e.topic &&
        (
          await query(
            "select id from categories where id=$1 union select id from locations where id=$1",
            [e.topic],
          )
        )[0]?.id;
      await query(
        `with e as (insert into analytics_events(kind,source,business_id,topic) values($1,$2,$3,$4) returning id,kind) insert into search_events select id,$4,$5 from e where kind='search_performed'`,
        [e.kind, e.source, e.business_id || null, topic || null, e.count || 0],
      );
      return reply();
    }
    if (action === "report") {
      const r = z
        .object({
          message: z.string().trim().min(5).max(1000),
          id: z.uuid().optional(),
        })
        .parse(await req.json());
      await query(
        "insert into information_reports(message,business_id) values($1,(select id from directory where id=$2 and " +
          publicWhere(preview) +
          "))",
        [r.message, r.id || null],
      );
      return reply();
    }
    if (action === "login") {
      const a = z
        .object({ email: z.string(), password: z.string().min(1) })
        .parse(await req.json());
      return (await login(a.email, a.password))
        ? reply()
        : reply("Access denied", 401);
    }
    if (action === "logout") {
      await logout();
      return reply();
    }
    const actor = await user();
    if (!actor) return reply("Administrator access required", 401);
    if (action === "upload") {
      if (
        !["image/jpeg", "image/webp", "image/png"].includes(
          req.headers.get("content-type") || "",
        )
      )
        return reply("JPEG, PNG or WebP required", 400);
      const image = sharp(Buffer.from(await req.arrayBuffer()), {
        limitInputPixels: 24000000,
      });
      if (!["jpeg", "png", "webp"].includes((await image.metadata()).format))
        return reply("Unsupported file", 400);
      const data = await image
          .rotate()
          .resize({ width: 1800, withoutEnlargement: true })
          .webp({ quality: 85 })
          .toBuffer(),
        id = randomUUID() + ".webp";
      let url = "/api/media?id=" + id;
      if (preview) await writeFile(".preview/" + id, data);
      else {
        const bucket = await uploadBucket();
        const { error } = await bucket.upload(id, data, {
          contentType: "image/webp",
        });
        if (error) throw error;
        url = bucket.getPublicUrl(id).data.publicUrl;
      }
      await query("insert into media(url) values($1)", [url]);
      await query(
        "insert into admin_audit_logs(actor,action,subject) values($1,'upload',$2)",
        [actor, url],
      );
      return Response.json({ url });
    }
    const body = await req.json();
    await (
      await database()
    ).transaction(async (q) => {
      let subject = "";
      if (action === "save" || action === "import") {
        const rows = z
          .array(business)
          .min(1)
          .max(250)
          .parse(action === "save" ? [body] : body);
        for (const b of rows) {
          if (action === "import") {
            delete b.id;
            b.status = "draft";
            b.featured = null;
          }
          if (
            preview &&
            b.id &&
            b.is_verified &&
            (await q("select 1 from businesses where id=$1 and demo", [b.id]))
              .length
          )
            throw Error("Demo");
          subject = await save(q, b);
        }
      } else if (action === "delete" || action === "resolve") {
        subject = z.uuid().parse(body.id);
        await q(
          action === "delete"
            ? "delete from businesses where id=$1"
            : "update information_reports set resolved=true where id=$1",
          [subject],
        );
      } else if (action === "homepage") {
        const home = homeSchema.parse(body);
        const ids = await q("select id,parent from categories");
        if (
          home.tiles.some((k) => !ids.some((c) => !c.parent && c.id === k)) ||
          home.services.some((k) => !ids.some((c) => c.parent && c.id === k))
        )
          throw Error("Unknown selection");
        await q(
          "update site_settings set data=jsonb_set(data,'{home}',$1::text::jsonb)",
          [JSON.stringify(home)],
        );
      } else if (action === "settings") {
        await q("update site_settings set data=data || $1::text::jsonb", [
          JSON.stringify(settings.parse(body)),
        ]);
      } else if (["categories", "locations"].includes(action)) {
        const x = item.parse(body);
        subject = x.id;
        if (action === "categories")
          await q(
            "insert into categories(id,position,image,icon,parent) values($1,$2,$3,$4,$5) on conflict(id) do update set position=$2,image=$3,icon=$4",
            [x.id, x.position, x.image, x.icon, x.parent || null],
          );
        else
          await q(
            "insert into locations values($1,$2,$3,$4) on conflict(id) do update set position=$2,image=$3",
            [x.id, x.position, x.image, x.icon],
          );
        for (const l of ["en", "bg"] as const)
          await q(
            "insert into " +
              (action === "categories" ? "category" : "location") +
              "_translations values($1,$2,$3,$4) on conflict(item,lang) do update set name=$3,description=$4",
            [x.id, l, x[l], x[l === "en" ? "intro_en" : "intro_bg"]],
          );
      } else if (action === "remove-location") {
        subject = z.string().parse(body.id);
        await q("delete from locations where id=$1", [subject]);
      } else throw Error("Unsupported");
      await q(
        "insert into admin_audit_logs(actor,action,subject) values($1,$2,$3)",
        [actor, action, subject],
      );
    });
    return reply();
  } catch (err) {
    if (err instanceof z.ZodError)
      return reply(
        err.issues.map((i) => i.path.join(".") + " " + i.message).join(" · "),
        400,
      );
    const code = (err as { code?: string }).code;
    if (!preview) console.error("RazlogHub operation failed", action, code);
    else console.error(err);
    return reply(
      code === "23505"
        ? "Duplicate slug or repeated field value"
        : code === "23503"
          ? "Check linked categories and locations"
          : "Could not save. Check the fields, file or server configuration.",
      400,
    );
  }
}
