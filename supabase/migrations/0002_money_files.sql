-- Money (spending, budgets) and the list of saved files. Run after 0001.
create table public.money (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  day date not null,
  kind text not null check (kind in ('in','out')),
  category text not null check (length(category) between 1 and 60),
  amount numeric(12,2) not null check (amount > 0),
  note text not null default '',
  paid_by text not null default ''
);
create index money_day_idx on public.money (day desc);

create table public.budgets (
  category text primary key check (length(category) between 1 and 60),
  amount numeric(12,2) not null check (amount > 0)
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(name) between 1 and 200),
  folder text not null check (length(folder) between 1 and 60),
  path text not null unique,
  size bigint not null default 0,
  type text not null default '',
  project_id uuid references public.projects(id) on delete set null,
  by text not null default '',
  ready boolean not null default false
);
create index files_folder_idx on public.files (folder, created_at desc);
create index files_project_idx on public.files (project_id) where project_id is not null;

alter table public.money enable row level security;
alter table public.budgets enable row level security;
alter table public.files enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.money, public.budgets, public.files from %I', r);
    end if;
  end loop;
end $$;
