-- Solar monitor: sites, daily readings and fault progress, all scoped to the signed-in owner.
create table public.monitor_sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  brand text not null default '' check (char_length(brand) <= 40),
  kwp numeric not null check (kwp > 0 and kwp <= 100000),
  self_use_pct numeric not null default 70 check (self_use_pct between 0 and 100),
  import_pence numeric not null check (import_pence between 0 and 200),
  export_pence numeric not null check (export_pence between 0 and 200),
  circuits text[] not null check (cardinality(circuits) between 2 and 48),
  created_at timestamptz not null default now()
);
create index monitor_sites_owner on public.monitor_sites (owner_id);

create table public.monitor_daily_readings (
  site_id uuid not null references public.monitor_sites (id) on delete cascade,
  day date not null,
  kwh jsonb not null check (jsonb_typeof(kwh) = 'array'),
  primary key (site_id, day)
);

create table public.monitor_fault_progress (
  site_id uuid not null references public.monitor_sites (id) on delete cascade,
  fault_key text not null check (char_length(fault_key) <= 120),
  status text not null default 'new' check (status in ('new', 'told', 'fixed')),
  note text not null default '' check (char_length(note) <= 400),
  updated_at timestamptz not null default now(),
  primary key (site_id, fault_key)
);

alter table public.monitor_sites enable row level security;
alter table public.monitor_daily_readings enable row level security;
alter table public.monitor_fault_progress enable row level security;

create policy "own monitor sites" on public.monitor_sites for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "readings of own monitor sites" on public.monitor_daily_readings for all to authenticated
  using (site_id in (select id from public.monitor_sites where owner_id = (select auth.uid())))
  with check (site_id in (select id from public.monitor_sites where owner_id = (select auth.uid())));
create policy "progress on own monitor sites" on public.monitor_fault_progress for all to authenticated
  using (site_id in (select id from public.monitor_sites where owner_id = (select auth.uid())))
  with check (site_id in (select id from public.monitor_sites where owner_id = (select auth.uid())));

revoke all on public.monitor_sites, public.monitor_daily_readings, public.monitor_fault_progress from anon;
grant select, insert, update, delete on public.monitor_sites, public.monitor_daily_readings, public.monitor_fault_progress to authenticated;

create function public.create_monitor_site(site jsonb, readings jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare new_id uuid;
begin
  insert into public.monitor_sites (name, brand, kwp, self_use_pct, import_pence, export_pence, circuits)
  values (site->>'name', site->>'brand', (site->>'kwp')::numeric, (site->>'self_use_pct')::numeric,
    (site->>'import_pence')::numeric, (site->>'export_pence')::numeric,
    array(select jsonb_array_elements_text(site->'circuits')))
  returning id into new_id;
  insert into public.monitor_daily_readings (site_id, day, kwh)
  select new_id, (r->>'day')::date, r->'kwh' from jsonb_array_elements(readings) r;
  return new_id;
end $$;
revoke all on function public.create_monitor_site(jsonb, jsonb) from public, anon;
grant execute on function public.create_monitor_site(jsonb, jsonb) to authenticated;
