-- Additive local-only seed. The marker keeps later edits and removals intact.
do $$
declare r record;
begin
 if exists(select from businesses where demo) and not exists(select from site_settings where data ? 'cityPreview') then
 for r in select * from (values
 ('linen-studio','Linen Studio','cleaning','/s1.webp','Apartment cleaning and linen changes for homes and holiday rentals.','Почистване на апартаменти и смяна на бельо за частни домове и ваканционни имоти.'),
 ('ledger-atelier','Ledger Atelier','accountants','/s9.webp','Bookkeeping and payroll for independent professionals and small teams.','Счетоводство и работни заплати за свободни професии и малки екипи.'),
 ('birch-dental','Birch Dental','dentists','/s4.webp','Routine checkups and preventive dental care for families.','Профилактични прегледи и дентална грижа за цялото семейство.'),
 ('valley-ritual','Valley Ritual','massage','/s7.webp','A quiet studio for relaxation and sports massage.','Спокойно студио за релаксиращ и спортен масаж.')
 ) as x(slug,name,service,image,en,bg)
 loop
 if not exists(select 1 from businesses b where b.slug=r.slug) then
 insert into businesses(slug,name,status,primary_location_id,cover_image_url,demo,published_at)
 values(r.slug,r.name,'published','razlog',r.image,true,now()-interval '10 days');
 insert into business_translations select id,'en',r.en from businesses where slug=r.slug;
 insert into business_translations select id,'bg',r.bg from businesses where slug=r.slug;
 insert into business_categories select id,r.service,0 from businesses where slug=r.slug;
 insert into business_images select id,r.image,0 from businesses where slug=r.slug;
 insert into business_languages select id,'EN',0 from businesses where slug=r.slug;
 insert into business_languages select id,'BG',1 from businesses where slug=r.slug;
 if r.service='massage' then insert into featured_placements(business_id,display_priority) select id,8 from businesses where slug=r.slug; end if;
 end if;
 end loop;
 update site_settings set data=data||'{"cityPreview":true}'::jsonb;
 end if;
end$$;
