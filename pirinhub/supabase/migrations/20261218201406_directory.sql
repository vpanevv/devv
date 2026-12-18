create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create schema hub;
set search_path=hub,public,extensions;
create table admin_users(id uuid primary key);
create table site_settings(id int primary key check(id=1), data jsonb not null);
insert into site_settings values(1,'{"days":90,"retention":90,"consent":true,"email":"","partners":[],"social":[]}');
create table categories(id text primary key, position int not null, image text not null, icon int ,parent text references categories(id));
create table category_translations (item text references categories on delete cascade, lang text check(lang in ('en','bg')), name text not null, description text not null,primary key(item,lang));
create table locations(id text primary key, position int not null, image text not null, icon int );
create table location_translations (item text references locations on delete cascade, lang text check(lang in ('en','bg')), name text not null, description text not null,primary key(item,lang));

create table businesses(
 id uuid primary key default gen_random_uuid(),slug text unique not null,name text not null,status text not null check(status in ('draft','published','archived')),
 primary_location_id text not null references locations, address text,latitude numeric,longitude numeric,logo_url text,cover_image_url text,google_maps_url text,google_reviews_url text,
 is_verified boolean not null default false,last_verified_at date,verification_source text,notes text,keywords text,demo boolean default false,
 published_at timestamptz,created_at timestamptz default now(),updated_at timestamptz default now(),
 check(not is_verified or (last_verified_at is not null and length(verification_source)>0)));
create function hub.touch() returns trigger language plpgsql set search_path = '' as $$begin new.updated_at=now();return new;end$$;
create trigger business_update before update on businesses for each row execute function hub.touch();
create index published on businesses(status,published_at desc);
create index city on businesses(primary_location_id);
create index trigram on businesses using gin(lower(name) gin_trgm_ops);
create table business_translations(business_id uuid references businesses on delete cascade, lang text,description text not null, primary key(business_id,lang));
create index descriptions on business_translations using gin(to_tsvector('simple',description));
create table business_categories(business_id uuid references businesses on delete cascade,value text references categories,position int not null,primary key(business_id,value));
create table business_service_areas(business_id uuid references businesses on delete cascade,value text references locations,position int not null,primary key(business_id,value));
create table business_services(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_images(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_languages(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_opening_hours(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_special_hours(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_contacts(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_attributes(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));
create table business_prices(business_id uuid references businesses on delete cascade,value text,position int not null,primary key(business_id,value));

create table featured_placements(business_id uuid references businesses on delete cascade,placement_type text default 'homepage',category_id text references categories,location_id text references locations,starts_at timestamptz default now(), ends_at timestamptz,is_sponsored boolean default false,display_priority int default 0,primary key(business_id,placement_type),check(ends_at>starts_at));
create table analytics_events(id bigint generated always as identity primary key,kind text,source text,business_id uuid references businesses on delete cascade,topic text,created_at timestamptz default now());
create index event_date on analytics_events(created_at,business_id);
create table search_events(id bigint primary key references analytics_events on delete cascade, service text,results int);
create table information_reports(id uuid primary key default gen_random_uuid(),business_id uuid references businesses on delete set null,message text,resolved boolean default false,created_at timestamptz default now());
create table admin_audit_logs(id bigint generated always as identity primary key,actor uuid,action text,subject text,created_at timestamptz default now());
create table media(url text primary key,created_at timestamptz default now());
create table limits(token text primary key, hits int default 1, expires timestamptz);
create index categories_parent on categories(parent);
create index category_membership on business_categories(value);
create index coverage on business_service_areas(value);
create index placement_category on featured_placements(category_id);
create index placement_location on featured_placements(location_id);
create index business_events on analytics_events(business_id);
create index business_reports on information_reports(business_id);
do $$declare t text;begin
 for t in select tablename from pg_tables where schemaname='hub' loop
 execute format('alter table hub.%I enable row level security',t);
 end loop;end$$;
revoke all on schema hub from public;
create view directory with(security_invoker=true) as select b.*,
(select description from business_translations where business_id=b.id and lang='en') en,
(select description from business_translations where business_id=b.id and lang='bg') bg,
(select display_priority from featured_placements where business_id=b.id and placement_type='homepage' and not is_sponsored and starts_at<=now() and (ends_at is null or ends_at>now())) featured,
(select ends_at from featured_placements where business_id=b.id and placement_type='homepage') expires,
array(select value from business_categories where business_id=b.id order by position) categories,
array(select value from business_service_areas where business_id=b.id order by position) service_areas,
array(select value from business_services where business_id=b.id order by position) services,
array(select value from business_images where business_id=b.id order by position) images,
array(select value from business_languages where business_id=b.id order by position) languages,
array(select value from business_opening_hours where business_id=b.id order by position) opening_hours,
array(select value from business_special_hours where business_id=b.id order by position) special_hours,
array(select value from business_contacts where business_id=b.id order by position) contacts,
array(select value from business_attributes where business_id=b.id order by position) attributes,
array(select value from business_prices where business_id=b.id order by position) prices from businesses b;
