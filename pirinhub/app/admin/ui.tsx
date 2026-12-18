"use client";
import { HomeEditor } from "./home-editor";
import { inTown } from "@/lib/city";
import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from "recharts";
import { Menu, ArrowUp, Trash2 } from "lucide-react";
import Papa from "papaparse";
import {
  type Business,
  type Data,
  type Item,
  type Settings,
  fields,
  attributes,
} from "@/lib/model";
import { business } from "@/lib/validation";
import { includesService } from "@/lib/search";
import { Profile } from "../listing";
import { Logo } from "../controls";
type RecordData = Partial<Business> | Item | Settings;
export type Stats = {
  day: string;
  kind: string;
  source: string;
  business_id: string;
  topic: string;
  n: number;
};
async function request(action: string, value: unknown) {
  if (value instanceof File && value.size > 4000000)
    throw new Error("Choose an image under 4 MB.");
  const res = await fetch("/api/" + action, {
    method: "POST",
    body: value instanceof File ? value : JSON.stringify(value),
  });
  const json = await res.json();
  if (!res.ok) throw Error(json.error);
  return json;
}
export function Login({ local }: { local: boolean }) {
  const { register, handleSubmit, formState } = useForm<{
    email: string;
    password: string;
  }>();
  const [error, set] = useState("");
  return (
    <form
      className="panel signin"
      onSubmit={handleSubmit(async (v) => {
        try {
          await request("login", v);
          location.reload();
        } catch (e) {
          set(String(e));
        }
      })}
    >
      <Logo l="en" />
      <h3>{local ? "Local preview · Admin" : "Administrator access"}</h3>
      <input
        type={local ? "hidden" : "email"}
        placeholder="Email"
        aria-label="Email"
        required={!local}
        {...register("email")}
      />
      <input
        type="password"
        aria-label="Password"
        placeholder="Password"
        required
        {...register("password")}
      />
      <button className="btn" disabled={formState.isSubmitting}>
        Sign in
      </button>
      <p role="alert">{error}</p>
    </form>
  );
}
const fresh = {
  name: "",
  slug: "",
  status: "draft",
  primary_location_id: "",
  address: "",
  latitude: null,
  longitude: null,
  logo_url: "",
  google_maps_url: "",
  google_reviews_url: "",
  is_verified: false,
  last_verified_at: null,
  verification_source: "",
  notes: "",
  keywords: "",
  en: "",
  bg: "",
  featured: null,
  expires: null,
  categories: [],
  service_areas: [],
  services: [],
  languages: ["BG"],
  images: [],
  opening_hours: [],
  special_hours: [],
  contacts: [],
  attributes: [],
  prices: [],
};
const tabs = [
  "Overview",
  "Businesses",
  "Categories",
  "Locations",
  "Featured businesses",
  "Analytics",
  "Information reports",
  "Media library",
  "Settings",
  "Maintenance",
  "Homepage",
];
const hints: Record<string, string> = {
  en: "English",
  bg: "Български",
  services: "English | Bulgarian, one per line",
  prices: "English | Bulgarian, one per line",
  opening_hours:
    "1:09:00-17:00 · 1 is Monday. Repeat days for split shifts. Use 7:closed for Sunday.",
  special_hours: "YYYY-MM-DD:closed or YYYY-MM-DD:10:00-16:00",
  contacts:
    "One per line. Use phone:+…, whatsapp:+…, viber:+…, email:…, website:https://…, instagram:https://… or facebook:https://…",
  languages: "Two-letter codes, one per line",
  featured: "Homepage priority, lowest first. Leave blank for none.",
  expires: "Local time",
  days: "Verification reminder in days",
  retention: "Analytics retention in days",
  consent: "Require opt-in for analytics",
  partners: "Approved partners only, one per line",
  social: "HTTPS links, one per line",
  icon: "Symbol number 0–13",
};
function download(rows: object[], name: string) {
  const url = URL.createObjectURL(
    new Blob(["\ufeff", Papa.unparse(rows, { escapeFormulae: true })], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
function Metrics({ stats, data }: { stats: Stats[]; data: Data }) {
  const [days, range] = useState(30),
    [id, select] = useState(""),
    [month, period] = useState("");
  const [now] = useState(Date.now);
  const cutoff = new Date(now - (days - 1) * 86400000).toLocaleDateString(
    "sv-SE",
    { timeZone: "Europe/Sofia" },
  );
  const rows = stats.filter(
    (x) =>
      (month ? x.day.startsWith(month) : x.day >= cutoff) &&
      (!id || x.business_id === id),
  );
  const sum = (rs: Stats[]) => rs.reduce((n, x) => n + x.n, 0);
  const total = (key: string) => sum(rows.filter((x) => x.kind === key));
  const clicks = rows.filter((x) => x.kind.endsWith("_click"));
  const views = total("business_profile_view");
  const breakdown = (rs: Stats[], key: keyof Stats) =>
    Array.from(new Set(rs.map((x) => x[key] || "Other")))
      .map(
        (k) => [k, sum(rs.filter((x) => (x[key] || "Other") === k))] as const,
      )
      .sort((a, b) => b[1] - a[1]);
  const series = Array.from(new Set(rows.map((x) => x.day))).map((day) => ({
    day,
    views: sum(
      rows.filter((x) => x.day === day && x.kind === "business_profile_view"),
    ),
    clicks: sum(clicks.filter((x) => x.day === day)),
  }));
  const metrics = {
    views,
    clicks: sum(clicks),
    "Clicks per view": views
      ? ((100 * sum(clicks)) / views).toFixed(1) + "%"
      : "—",
    impressions: total("business_impression"),
  };
  const groups = {
    "Traffic sources": breakdown(
      rows.filter((x) => x.kind === "business_profile_view"),
      "source",
    ),
    "Contact actions": breakdown(clicks, "kind"),
    ...(!id
      ? {
          "Most searched services": breakdown(
            rows.filter((x) => x.kind === "search_performed"),
            "topic",
          ),
          "Searches without results": breakdown(
            rows.filter((x) => x.kind === "search_no_results"),
            "topic",
          ),
        }
      : {}),
  };
  return (
    <div className="panel">
      <div className="tools">
        <select
          aria-label="Date range"
          value={days}
          onChange={(e) => {
            range(+e.target.value);
            period("");
          }}
        >
          {[1, 7, 30, 90].map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "Today" : "Last " + n + " days"}
            </option>
          ))}
        </select>
        <input
          type="month"
          aria-label="Report month"
          value={month}
          onChange={(e) => period(e.target.value)}
        />
        <select
          aria-label="Business"
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All businesses</option>
          {data.businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>
      <div className="tools">
        {Object.entries(metrics).map(([k, v]) => (
          <div key={k}>
            <h2>{v}</h2>
            {k}
          </div>
        ))}
      </div>
      <p>
        Clicks indicate contact intent. Customer conversions are unknown.
        Multiple clicks can follow one view.
      </p>
      {series.length > 0 && (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={series}>
            <XAxis dataKey="day" />
            <Tooltip />
            <Bar dataKey="views" fill="#123f35" />
            <Bar dataKey="clicks" fill="#a2c533" />
          </BarChart>
        </ResponsiveContainer>
      )}
      {Object.entries(groups).map(([name, group]) => (
        <div key={name}>
          <b>{name}</b>
          <p>{group.map(([k, n]) => k + " (" + n + ")").join(" · ") || "—"}</p>
        </div>
      ))}
      <button
        className="btn"
        onClick={() =>
          download(
            [
              {
                business:
                  data.businesses.find((b) => b.id === id)?.name || "All",
                period: month || cutoff + " onward",
                ...metrics,
                detail: "Contact clicks are not confirmed customers",
              },
              ...Object.entries(groups).flatMap(([name, g]) =>
                g.map(([k, v]) => ({ detail: name + " / " + k + " / " + v })),
              ),
              ...series.map((x) => ({
                detail: x.day + " / views " + x.views + " / clicks " + x.clicks,
              })),
            ],
            "performance-" + (month || cutoff),
          )
        }
      >
        Export report CSV
      </button>
    </div>
  );
}
export function Dashboard({
  popular,
  start,
  data,
  stats,
  reports,
  media,
  local,
}: {
  popular: string[];
  start: number;
  data: Data;
  stats: Stats[];
  reports: Record<string, string>[];
  media: string[];
  local: boolean;
}) {
  const [tab, go] = useState(start),
    [collapsed, toggle] = useState(false),
    [edit, set] = useState<RecordData | null>(
      start === 8 ? data.settings : null,
    ),
    [error, alert] = useState(""),
    [preview, show] = useState(false),
    [term, search] = useState(""),
    [imports, load] = useState<Partial<Business>[]>([]),
    [busy, wait] = useState(false);
  const success = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (sessionStorage.getItem("saved") && success.current) {
      sessionStorage.removeItem("saved");
      success.current.textContent = "Changes saved";
      const timer = setTimeout(() => {
        if (success.current) success.current.textContent = "";
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, []);
  const { businesses, locations, categories, settings } = data;
  const [now] = useState(Date.now);
  const due = businesses.filter(
    (b) =>
      !b.last_verified_at ||
      Date.parse(b.last_verified_at) < now - settings.days * 86400000,
  );
  const type =
    tab === 2
      ? "categories"
      : tab === 3
        ? "locations"
        : tab === 8
          ? "settings"
          : "save";
  const value = edit as Record<string, unknown>;
  function change(k: string, v: unknown) {
    set({ ...edit, [k]: v });
  }
  function reset() {
    set(null);
    show(false);
    alert("");
    search("");
    load([]);
  }
  async function run(action: string, v: unknown) {
    wait(true);
    try {
      await request(action, v);
      if (action !== "logout") sessionStorage.setItem("saved", action);
      location.reload();
    } catch (e) {
      alert(String(e));
      wait(false);
    }
  }
  async function upload(files: FileList | null, key: string) {
    if (!files?.length) return;
    wait(true);
    try {
      const urls = [];
      for (const file of Array.from(files))
        urls.push((await request("upload", file)).url);
      if (!edit) location.reload();
      else
        change(
          key,
          key === "images"
            ? [...((value.images || []) as string[]), ...urls]
            : urls[0],
        );
    } catch (e) {
      alert(String(e));
    } finally {
      wait(false);
    }
  }
  function field(k: string) {
    const v = value[k],
      arr = Array.isArray(v),
      numeric = [
        "days",
        "retention",
        "icon",
        "position",
        "latitude",
        "longitude",
        "featured",
      ].includes(k);
    const options =
      k === "primary_location_id" || k === "service_areas"
        ? locations.map((x) => [x.id, x.en])
        : k === "categories"
          ? categories.map((x) => [x.id, (x.parent ? "↳ " : "") + x.en])
          : k === "attributes"
            ? Object.entries(attributes).map(([id, a]) => [id, a[0]])
            : k === "status"
              ? ["draft", "published", "archived"].map((id) => [id, id])
              : null;
    const title = k.replaceAll("_", " ");
    const input = options ? (
      <select
        aria-label={title}
        multiple={arr}
        size={arr ? 6 : 1}
        value={v as string | string[]}
        onChange={(e) =>
          change(
            k,
            arr
              ? Array.from(e.target.selectedOptions, (o) => o.value)
              : e.target.value,
          )
        }
      >
        {!arr && <option value="">Select</option>}
        {options.map(([id, n]) => (
          <option key={id} value={id}>
            {n}
          </option>
        ))}
      </select>
    ) : typeof v === "boolean" ? (
      <input
        type="checkbox"
        checked={v}
        disabled={k === "is_verified" && !!value.demo}
        onChange={(e) => change(k, e.target.checked)}
      />
    ) : arr || ["en", "bg", "notes", "intro_bg", "intro_en"].includes(k) ? (
      <textarea
        rows={3}
        defaultValue={arr ? v.join("\n") : String(v || "")}
        key={k === "images" ? JSON.stringify(v) : k}
        onChange={(e) =>
          change(
            k,
            arr
              ? e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : e.target.value,
          )
        }
      />
    ) : (
      <input
        disabled={
          k === "id" &&
          !!(tab === 3 ? locations : categories).find((x) => x.id === v)
        }
        type={
          numeric
            ? "number"
            : k === "expires"
              ? "datetime-local"
              : k === "last_verified_at"
                ? "date"
                : "text"
        }
        step="any"
        value={
          k === "expires" && v
            ? new Date(
                Date.parse(String(v)) -
                  new Date(String(v)).getTimezoneOffset() * 60000,
              )
                .toISOString()
                .slice(0, 16)
            : k === "last_verified_at"
              ? String(v || "").slice(0, 10)
              : String(v ?? "")
        }
        onChange={(e) =>
          change(
            k,
            numeric
              ? e.target.value
                ? +e.target.value
                : null
              : k === "expires"
                ? e.target.value
                  ? new Date(e.target.value).toISOString()
                  : null
                : k === "last_verified_at"
                  ? e.target.value || null
                  : e.target.value,
          )
        }
      />
    );
    return (
      <div key={k}>
        <label>
          {title}
          {hints[k] && <small> · {hints[k]}</small>}
          {input}
        </label>
        {["images", "logo_url", "image"].includes(k) && (
          <input
            aria-label={"Upload " + k}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple={k === "images"}
            onChange={(e) => upload(e.target.files, k)}
          />
        )}
        {k === "images" &&
          arr &&
          v.map((url, i) => (
            <div className="tools" key={i}>
              <img width="80" src={url} alt="" />
              {i === 0 ? (
                "Cover"
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    change(k, [
                      ...v.slice(0, i - 1),
                      url,
                      v[i - 1],
                      ...v.slice(i + 1),
                    ])
                  }
                >
                  <ArrowUp /> Move up
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  change(
                    k,
                    v.filter((x) => x !== url),
                  )
                }
              >
                <Trash2 /> Remove
              </button>
            </div>
          ))}
      </div>
    );
  }
  function csv(text: string) {
    try {
      const parsed = Papa.parse<Record<string, string>>(text, {
        header: true,
        skipEmptyLines: true,
      });
      if (
        parsed.errors.length ||
        !parsed.data.length ||
        parsed.data.length > 250
      )
        throw Error("Use 1–250 valid CSV rows");
      const slugs = new Set(businesses.map((b) => b.slug));
      const rows = parsed.data.map((r, i) => {
        const b: Record<string, unknown> = {
          ...fresh,
          ...r,
          status: "draft",
          is_verified: false,
          featured: null,
          expires: null,
          last_verified_at: null,
        };
        delete b.id;
        for (const k of fields) b[k] = r[k] ? JSON.parse(r[k]) : fresh[k];
        for (const k of ["latitude", "longitude"]) b[k] = r[k] ? +r[k] : null;
        const result = business.safeParse(b);
        if (!result.success)
          throw Error(
            "Row " +
              (i + 2) +
              " " +
              result.error.issues
                .map((x) => x.path + " " + x.message)
                .join(", "),
          );
        if (
          !locations.some((l) => l.id === result.data.primary_location_id) ||
          result.data.service_areas.some(
            (id) => !locations.some((l) => l.id === id),
          ) ||
          result.data.categories.some(
            (id) => !categories.some((c) => c.id === id),
          )
        )
          throw Error("Row " + (i + 2) + " unknown category or location");
        if (slugs.has(result.data.slug))
          throw Error("Duplicate slug " + r.slug);
        slugs.add(result.data.slug);
        return result.data;
      });
      load(rows);
      alert("");
    } catch (e) {
      load([]);
      alert(String(e));
    }
  }
  const list =
    tab === 9
      ? due
      : tab === 4
        ? businesses
            .filter((b) => b.featured != null)
            .sort((a, b) => a.featured! - b.featured!)
        : businesses;
  return (
    <div className={"admin " + (collapsed ? "compact" : "")}>
      <nav>
        <button onClick={() => toggle(!collapsed)}>
          <Menu /> {!collapsed && "RazlogHub"}
        </button>
        {!collapsed && (
          <>
            {tabs.map((x, i) => (
              <button
                key={x}
                className={tab === i ? "current" : ""}
                onClick={() => {
                  history.replaceState(null, "", "?tab=" + i);
                  reset();
                  go(i);
                  if (i === 8) set(settings);
                }}
              >
                {x}
              </button>
            ))}
            <button onClick={() => run("logout", {})}>Sign out</button>
          </>
        )}
      </nav>
      <main>
        {local && <small>LOCAL PREVIEW · Fictional directory</small>}
        <h2>{tabs[tab]}</h2>
        <p role="status" ref={success} />
        {error && <div role="alert">{error}</div>}
        {tab === 10 ? (
          <HomeEditor
            popular={popular}
            data={data}
            busy={busy}
            publish={(v) => run("homepage", v)}
            upload={async (f) => (await request("upload", f)).url}
          />
        ) : edit ? (
          <>
            <div className="tools">
              <button onClick={reset}>Back</button>
              {type === "save" && (
                <button onClick={() => show(!preview)}>
                  {preview ? "Edit" : "Preview"}
                </button>
              )}
            </div>
            <div hidden={!preview}>
              {preview && (
                <Profile
                  d={data}
                  b={{ ...edit, demo: true } as Business}
                  source="direct"
                  l="en"
                />
              )}
            </div>
            <div hidden={preview}>
              <form
                className="panel editor"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(type, edit);
                }}
              >
                {(type === "save"
                  ? Object.keys(fresh)
                  : Object.keys(value).filter(
                      (k) => !["parent", "home", "cityPreview"].includes(k),
                    )
                ).map(field)}
                <div className="tools">
                  <button disabled={busy} className="btn">
                    Save changes
                  </button>
                  {!!value.id && ["save", "locations"].includes(type) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Permanently delete this record?"))
                          run(type === "save" ? "delete" : "remove-location", {
                            id: value.id,
                          });
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </form>
            </div>
          </>
        ) : (
          <>
            {tab === 0 && (
              <>
                <div className="panel">
                  <div className="tools">
                    {[
                      ["Total", businesses.length],
                      [
                        "Published",
                        businesses.filter((x) => x.status === "published")
                          .length,
                      ],
                      [
                        "Drafts",
                        businesses.filter((x) => x.status === "draft").length,
                      ],
                      ["Due for verification", due.length],
                    ].map(([k, n]) => (
                      <div key={k}>
                        <h2>{n}</h2>
                        {k}
                      </div>
                    ))}
                  </div>
                  <h3>Recently added</h3>
                  {[...businesses]
                    .sort((a, b) => b.created_at.localeCompare(a.created_at))
                    .slice(0, 5)
                    .map((b) => (
                      <button key={b.id} onClick={() => set(b)}>
                        {b.name}
                      </button>
                    ))}
                  <h3>By category</h3>
                  {categories
                    .filter((x) => !x.parent)
                    .map(
                      (c) =>
                        c.en +
                        " (" +
                        businesses.filter((b) =>
                          includesService(b, categories, c.id),
                        ).length +
                        ")",
                    )
                    .join(" · ")}
                  <h3>By location</h3>
                  {locations
                    .map(
                      (c) =>
                        c.en +
                        " (" +
                        businesses.filter((b) => b.primary_location_id === c.id)
                          .length +
                        ")",
                    )
                    .join(" · ")}
                </div>
              </>
            )}
            {[0, 5].includes(tab) && <Metrics data={data} stats={stats} />}
            {[1, 4, 9].includes(tab) && (
              <div className="panel">
                <div className="tools">
                  <button className="btn" onClick={() => set(fresh)}>
                    New business
                  </button>
                  <button
                    onClick={() =>
                      download(
                        businesses.length
                          ? businesses.map((b) => ({
                              ...b,
                              ...Object.fromEntries(
                                fields.map((k) => [k, JSON.stringify(b[k])]),
                              ),
                            }))
                          : [fresh],
                        "directory",
                      )
                    }
                  >
                    Export CSV
                  </button>
                </div>
                <details>
                  <summary>Import CSV</summary>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={async (e) =>
                      csv((await e.target.files?.[0]?.text()) || "")
                    }
                  />
                  {imports.length > 0 && (
                    <>
                      {imports.map((b) => (
                        <p key={b.slug}>
                          {b.name} · {b.slug} · {b.primary_location_id}
                        </p>
                      ))}
                      <button
                        className="btn"
                        disabled={busy}
                        onClick={() => run("import", imports)}
                      >
                        Import {imports.length} drafts
                      </button>
                    </>
                  )}
                </details>
                <input
                  placeholder="Find by name"
                  value={term}
                  onChange={(e) => search(e.target.value)}
                />
                {list
                  .filter((b) =>
                    b.name.toLowerCase().includes(term.toLowerCase()),
                  )
                  .map((b) => (
                    <div key={b.id} className="line">
                      <button onClick={() => set(b)}>{b.name}</button>
                      <small>
                        {b.status}
                        {b.status === "published" && !inTown(b)
                          ? " · Outside Razlog"
                          : ""}
                        {b.featured != null ? " · Homepage #" + b.featured : ""}
                      </small>
                      <div className="tools">
                        <button
                          onClick={() =>
                            set({
                              ...b,
                              id: undefined,
                              name: b.name + " copy",
                              slug: b.slug + "-copy",
                              status: "draft",
                              is_verified: false,
                              last_verified_at: null,
                              verification_source: "",
                              featured: null,
                              expires: null,
                            })
                          }
                        >
                          Duplicate
                        </button>
                        <button
                          disabled={busy}
                          onClick={() =>
                            run("save", {
                              ...b,
                              status:
                                b.status === "archived" ? "draft" : "archived",
                              featured: null,
                              expires: null,
                            })
                          }
                        >
                          {b.status === "archived" ? "Restore" : "Archive"}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
            {[2, 3].includes(tab) && (
              <div className="panel">
                {tab === 3 && (
                  <button
                    className="btn"
                    onClick={() =>
                      set({
                        id: "",
                        en: "",
                        bg: "",
                        intro_en: "",
                        intro_bg: "",
                        image: "/p0.webp",
                        position: locations.length,
                        icon: 0,
                      })
                    }
                  >
                    New location
                  </button>
                )}
                {(tab === 2 ? categories : locations).map((x) => (
                  <button key={x.id} onClick={() => set(x)}>
                    {x.parent ? "↳ " : ""}
                    {x.en} · {x.bg}
                  </button>
                ))}
              </div>
            )}
            {tab === 6 && (
              <div className="panel">
                {reports.length
                  ? reports.map((r) => (
                      <div key={r.id}>
                        <h3>{r.name || "Directory"}</h3>
                        <p>{r.message}</p>
                        <button onClick={() => run("resolve", r)}>
                          Resolve
                        </button>
                      </div>
                    ))
                  : "No outstanding reports"}
              </div>
            )}
            {tab === 7 && (
              <div className="panel">
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => upload(e.target.files, "")}
                />
                {media.map((url) => (
                  <div key={url}>
                    <img width="170" src={url} alt="" />
                    {url}
                  </div>
                ))}
              </div>
            )}
            {tab === 8 && (
              <button onClick={() => set(settings)}>Edit settings</button>
            )}
          </>
        )}
      </main>
    </div>
  );
}
