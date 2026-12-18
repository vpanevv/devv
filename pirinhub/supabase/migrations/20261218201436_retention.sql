create extension if not exists pg_cron;
select cron.schedule('razloghub-retention','17 2 * * *',$$
delete from hub.analytics_events where created_at < now() - (select (data->>'retention')::int from hub.site_settings) * interval '1 day';
delete from hub.limits where expires < now();
$$);
