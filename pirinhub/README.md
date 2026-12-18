# RazlogHub

An independent bilingual service directory exclusively for Razlog, Bulgaria. The public site runs on Next.js App Router, React, strict TypeScript and PostgreSQL. There are no visitor accounts. The owner manages listings at `/admin`.

## Connected Supabase project

[RazlogHub in Frankfurt](https://supabase.com/dashboard/project/rgiiqngvmcgnrmnmckqi) has the six versioned SQL migrations in `supabase/migrations` applied. Their timestamps match the hosted migration history. The directory uses the private `hub` schema. The taxonomy is included in migration history. Do not replay it on the connected database.

On this workstation `npm run build` followed by `npm start` reads the ignored, owner-only `.env.production.local` and uses the live database. Development stays isolated. The administrator is configured and public registration is disabled. Local production uses the direct database endpoint. Netlify builds route the original RazlogHub app connection through Supabase’s IPv4 transaction pooler on port 6543. Both connections verify TLS certificates. The production build passed admin login and both homepage languages with direct database access blocked.

The pooler uses the username `pirinhub_app.rgiiqngvmcgnrmnmckqi` and host `aws-0-eu-central-1.pooler.supabase.com`. Keep the original credentials in Netlify. The app maps only this project's direct endpoint and role. Other projects must supply their own pooler URL. Prepared statements are disabled and the app uses transaction-local search paths. When rotating the app role password, use a long random value and check both endpoints. This pooler requested 4,096 SCRAM iterations and rejected the previous 16,384-iteration verifier. See the [Supavisor compatibility fix](https://github.com/supabase/supavisor/pull/1222).

## Deploy the connected app to Netlify

1. Set the base directory to `pirinhub` when importing the parent repository. Use Netlify’s [Next.js integration](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/) with Node 22, `npm run build` and `.next`.
2. In Netlify’s production environment, set the four variables from the ignored `.env.production.local` for builds and functions. Add `SITE_URL` using your final HTTPS origin. Keep production credentials out of untrusted previews. Never deploy `PREVIEW_PASSWORD`. No Supabase secret or service role key is required.
3. Check that the homepage loads and that `/admin` accepts your login on the exact configured origin. Upload a public-safe image and check it loads from Storage. Files in `business-images` are publicly readable by URL, including images for unpublished drafts.

| Variable | Value |
| --- | --- |
| SITE_URL | Exact public HTTPS origin without a trailing slash. Used for canonical metadata and same-origin POST checks. |
| DATABASE_URL | Direct or transaction pooler connection string with the custom login and URL-encoded password. Preserve the project reference suffix in the pooler username. Use a URL without SSL overrides. See [connection options](https://supabase.com/docs/guides/database/connecting-to-postgres). |
| DATABASE_CA | Optional trusted PEM chain if required by the database host. Literal backslash-n sequences are expanded. |
| SUPABASE_URL | Project URL |
| SUPABASE_PUBLISHABLE_KEY | Project publishable key used for admin password sign-in and user checks. Uploads use the signed-in administrator’s access token. |

## Upgrade an existing installation

Keep the existing project folder, database URL, Auth account, Storage bucket, database role and cookies. No schema change or production seed is required. Do not rerun creation scripts against a populated project. The legacy folder and database names in the setup commands are intentional. Back up the existing database before deployment.

A business appears publicly only when published and either based in Razlog or explicitly assigned the service area with ID `razlog`. The latter should be assigned only after confirmation. Businesses outside this scope keep their existing status, placements and data. Administrators can still open them in Businesses. Production excludes demos. Neither eligibility nor verification depends on payment.

The proxy permanently redirects the old location pages to the directory, removes location query parameters and maps old service paths to the single-city equivalents. Bulgarian slugs are stable in `lib/slugs.ts` even if an administrator renames a category. Both languages link to each other using canonical paths. The old location records stay available to the owner.

## Homepage publishing

Open **Admin → Homepage**. Edit the English and Bulgarian title, caption, supporting text and SEO description. Put the line break where the headline should wrap. Choose the six ordered tiles, optional illustrations, service links and visible sections. Photos come from the corresponding category records. Use **Categories** to change their wording, cover or icon. Use **Businesses** to set homepage priority and expiry. The three highest-ranked active local placements appear in the spotlight, with lower numbers first. Approved business stories are managed on the Homepage tab. The partner names live in Settings and require the separate visibility switch.

Use **Preview homepage** to inspect both languages, then return to the editor and **Publish homepage**. Unsaved changes are held in memory. Publishing updates only the home key in the existing settings record. General settings edits preserve that key. The preview is read-only and uses the same public content components. Uploads go to the public media library immediately. Avoid confidential files. To revert an edit, restore the previous settings or re-enter the defaults from lib/city.ts.

The included panorama is Atanast’s [Razlog Skyline](https://commons.wikimedia.org/wiki/File:Razlog_Skyline.jpg). The viewpoint is unconfirmed. Keep the public credit and CC BY-SA license for its WebP and social card. The town section uses the existing lake photo. Replace illustrations and demonstration photos with approved business images when creating real profiles. Update the social card and caption when changing photography. The full legacy image credits remain at public/credits.txt.

## Run locally

Use Node 22.21 or compatible Node 22 LTS, npm and port 3000. From this folder run

```sh
npm ci
test -f .env.local || printf 'PREVIEW_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env.local
npm run dev
```

Open [English](http://127.0.0.1:3000/en), [Bulgarian](http://127.0.0.1:3000/bg) or [admin](http://127.0.0.1:3000/admin). In local mode enter only the password in `.env.local`. If that file already exists set a long random PREVIEW_PASSWORD manually. Keep it private. Do not expose the development server.

With DATABASE_URL unset, development initializes PGlite in `.preview/db` on first request, applies the shared PostgreSQL schema, taxonomy and 32 fictional profiles. The separate scripts/razlog-demo.sql adds four local examples once. The default preview contains 12 Razlog listings and preserves the other 24 internally. Uploads stay in `.preview`. Use one server process. To reset, stop it and move `.preview` to a backup directory before restarting. No live services are required. Seed changes take effect on a new database. Preview pages are marked noindex, demo contacts are disabled and verification is blocked for demo rows. Preview sessions use a local password and cookie. Production cannot activate the local adapter.

## Provision a separate Supabase project

For a new installation use a fresh Supabase project in an appropriate region. Keep staging separate. Never point development tests at real data. Save backups and test recovery before importing business records.

1. In Supabase Auth disable new user signups, anonymous sign-ins and unused providers. Create the owner account privately in the dashboard and copy its UUID. Review [Auth configuration](https://supabase.com/docs/guides/auth/general-configuration).
2. In the SQL editor, as the migration owner, run `supabase/migrations/20261218201406_directory.sql`, then `20261218201416_supabase.sql`, then `supabase/migrations/20261218201423_taxonomy.sql` once. The seed contains only taxonomy. **Keep both demo SQL files out of production.** Keep the hub schema outside the exposed Data API schemas. The second migration creates the public business-images bucket. Only upload images cleared for public use, even for draft profiles. See [Storage bucket access](https://supabase.com/docs/guides/storage/buckets/fundamentals).
3. Run `supabase/migrations/20261218201428_runtime.sql` once. Privately set the password of the new pirinhub_app login, for example with the psql command `\password pirinhub_app` over a trusted connection. Use that login for DATABASE_URL. It can read the owner allowlist and append audit entries. The browser never has this connection. The app authorizes writes on the server. No anonymous or authenticated role receives direct table access.
4. Insert the owner UUID using the migration owner connection.

```sql
insert into hub.admin_users(id) values ('REPLACE_WITH_OWNER_UUID');
```

5. Enable pg_cron and run `supabase/migrations/20261218201436_retention.sql` once for daily cleanup. Analytics also expire when the dashboard is opened. Schedule periodic manual review of free-text reports and audit records.
6. Run `supabase/migrations/20261218202520_admin_image_uploads.sql` once. The [Storage insert policy](https://supabase.com/docs/guides/storage/security/access-control) checks the authenticated user against the administrator list and accepts only UUIDv4 WebP filenames. Use the deployment instructions above with the new project’s own credentials.
7. Deploy, verify the site origin, sign in, and test a draft, a photo, publication, phone links, language switching, report resolution, analytics consent and unpublishing in staging. Check robots.txt, sitemap.xml, metadata and real-device performance. Revoke admin access by removing the allowlist row and revoking the Auth session. The app uses a short-lived access token cookie and requires sign-in again after expiry.
8. Add an operating contact email in Settings, approve the privacy and terms text for the actual operator, configure retention and consent, and confirm image rights and any partner names. Do this before public launch. No official partnerships are assumed.

## First real listing

In Businesses choose New business. Enter the name, stable lowercase slug, both descriptions and physical location. Select the most specific categories and explicitly include every confirmed service area, including the home town when applicable. Use Ctrl or Command to select multiple options. A parent category automatically matches its subcategories. The first gallery image becomes the cover. Move images up to change their order. Upload JPEG, PNG or WebP up to 4,000,000 bytes and 24 megapixels. The server decodes, resizes and re-encodes as WebP.

Use one entry per line for list fields. Languages use uppercase two-letter codes. Additional services and price lines use `English | Български`. Phone, WhatsApp and Viber require an international number with a leading plus sign. Contacts use `phone:`, `whatsapp:`, `viber:`, `email:`, `website:`, `instagram:` or `facebook:` followed immediately by the value. Websites and social links require HTTPS. Enter verified Google Maps and Google Reviews URLs in the separate fields.

Use `1:09:00-12:00` and `1:13:00-18:00` for a split Monday. Sunday is 7. A shift such as `5:22:00-02:00` ends on Saturday. Use `7:closed` for a known closure. Omit an unknown day. Special hours use `2027-01-01:closed` or `2027-01-02:10:00-15:00`. Opening status follows Europe/Sofia. Only mark verified with a date and source. Keep private details in notes. Search keywords can influence public results.

Save as draft, check Preview, then choose published and save. Choose archived to retire a listing. Restore returns it to draft. Homepage priority is optional and lower numbers appear first. Expiration uses the administrator's local input time and saves a UTC instant. Expiry removes the placement independently of publication. Maintenance defaults to 90 days.

CSV imports accept up to 250 rows and 3 MB. Export for the column layout. Minimum columns are name, slug, primary_location_id, categories, en and bg. List columns contain JSON arrays inside CSV cells, for example `"[""cleaning""]"`. Use IDs from supabase/migrations/20261218201423_taxonomy.sql. Check the preview and resolve duplicate slugs before import. Imports create drafts and reset verification and placement. Exported records can contain internal fields. Keep exports private and never import demo exports into production.

## Design and architecture

- `app/[lang]/[[...path]]` resolves locale, page, validated taxonomy paths, directory parameters and metadata on the server. The English default and language cookie are handled by proxy.ts. next-intl handles navigation messages. Typed bilingual copy and database translations cover the remaining public UI. The owner console is in English.
- `app/style.css`, `catalog.tsx`, `controls.tsx` and `listing.tsx` contain tokens, responsive patterns, custom category drawings, reduced-motion-aware CSS transitions, Lucide controls and shared profile components. Fonts are self-hosted. Logo variants are in public/brand. Install Manrope for editable SVG text. Photo provenance and licensing are in [credits](public/razlog-credits.txt). Stock photos illustrate services and fictional records.
- `lib/db.ts` selects the local or production adapter. PostgreSQL transactions save the profile, linked records, placement and audit entry together. Business rows are restricted by publication on public routes. Private notes and verification sources are removed server-side. The database view uses invoker privileges. SQL parameters are bound, with table names drawn from fixed sets.
- `lib/search.ts` applies bilingual aliases, transliteration, partial and single-edit matching, attributes and language filters. PostgreSQL full-text and trigram matches contribute to ranking. V1 reads the published directory into server memory per request and sends names and taxonomy for autocomplete. Benchmark and move candidate filtering, pagination and suggestions into indexed queries before large-scale expansion.
- `app/api/[action]` handles reports, analytics, authentication, authorized edits, imports and uploads. Requests have size and origin checks and database rate limits. On Netlify, rate limits use the x-nf-client-connection-ip header. Configure edge rate limits and inspect forwarding behavior before launch. The application stores short-lived hashed rate keys. Review host logs for query strings and IP retention.
- Analytics records service IDs or an unknown topic, never raw search text in the event tables. Recent queries stay in local storage. Consent defaults to opt-in in the footer. The overview groups events by Sofia day. In Analytics select a business and month to export CSV. Contact clicks measure intent and can exceed profile views. The popular section requires at least 20 matching searches per topic in retained data. No sponsored inventory is sold or rendered in V1. Reserved placement fields support future work. The optional Places interface in lib/places.ts is disabled pending a separate EEA, attribution and display review.

## Verification

```sh
npm run lint
npm run check
npm test
npm run build
npx playwright install chromium
# With a fresh local preview running on port 3000
npm run integration
node scripts/navigation.mjs
node scripts/look.mjs
node scripts/inspect.mjs
```

The browser tests use the local password, preview a seeded profile and the homepage, create and delete a temporary business, and produce local analytics. Use only a disposable preview. The screenshot script writes to /tmp. The database tests run in memory with PGlite. They cover taxonomy, demo isolation, placement expiry, access restrictions, opening hours and search. Integration exercises autocomplete, service queries, language switching, filters, admin authorization, draft visibility, edits and responsive layouts. Axe checks selected WCAG rules on four pages.

The local production build passed hosted PostgreSQL reads, live Auth sign-in and image upload. Anonymous upload attempts were rejected by both the app and Storage. Scheduled cleanup and Netlify deployment remain untested. Measure Lighthouse and Core Web Vitals on staging. Automated checks cannot certify WCAG conformance. Complete keyboard, screen reader and native device checks, editorial review of Bulgarian copy and legal review before launch.
