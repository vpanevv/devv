-- Run once as the migration owner. Set a strong generated password privately
-- before using this login. Keep hub out of the Data API exposed schema list.
create role pirinhub_app login noinherit;
grant usage on schema hub to pirinhub_app;
grant usage on schema extensions to pirinhub_app;
grant select on hub.directory to pirinhub_app;
grant usage on all sequences in schema hub to pirinhub_app;
do $$
declare t text;
begin
 for t in select tablename from pg_tables where schemaname='hub' loop
  if t='admin_users' then
   grant select on hub.admin_users to pirinhub_app;
   create policy owner_lookup on hub.admin_users for select to pirinhub_app using(true);
  elsif t='admin_audit_logs' then
   grant insert on hub.admin_audit_logs to pirinhub_app;
   create policy audit_insert on hub.admin_audit_logs for insert to pirinhub_app with check(true);
  else
   execute format('grant select,insert,update,delete on hub.%I to pirinhub_app',t);
   execute format('create policy server_access on hub.%I to pirinhub_app using(true) with check(true)',t);
  end if;
 end loop;
end$$;
