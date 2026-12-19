-- Haarmony Labs CRM, version 1.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- The app talks to these tables from its own server. Row level security is on with no
-- policies, so Supabase's public API cannot read or write anything here.

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 200),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.ad_spend (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid not null references public.ads(id) on delete cascade,
  day date not null,
  amount numeric(12,2) not null check (amount >= 0),
  unique (ad_id, day)
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  external_id text unique,
  source text not null check (source in ('Website','Meta form','WhatsApp','Referral','Instagram','Other')),
  ad_id uuid references public.ads(id) on delete set null,
  name text not null check (length(name) between 1 and 120),
  phone text not null check (phone ~ '^\+[0-9]{8,15}$'),
  business text not null default '',
  city text not null default '',
  need text not null default '',
  budget text not null default '',
  message text not null default '',
  page text not null default '',
  consent_text text not null default '',
  stage text not null default 'New' check (stage in ('New','Contacted','Qualified','Call booked','Proposal sent','Won','Lost')),
  owner text not null default '',
  value numeric(12,2) check (value >= 0),
  next_follow_up date,
  follow_up_note text not null default '',
  contacted_at timestamptz,
  closed_at timestamptz
);
create index leads_stage_idx on public.leads (stage);
create index leads_phone_idx on public.leads (phone);
create index leads_ad_idx on public.leads (ad_id);
create index leads_follow_idx on public.leads (next_follow_up) where next_follow_up is not null;

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  at timestamptz not null default now(),
  by text not null default '',
  kind text not null check (kind in ('created','stage','note','follow_up')),
  body text not null default ''
);
create index activities_lead_idx on public.activities (lead_id, at desc);
create index activities_at_idx on public.activities (at);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  created_at timestamptz not null default now(),
  name text not null check (length(name) between 1 and 160),
  client text not null default '',
  type text not null default 'Website' check (type in ('Website','CRM','Website and CRM','Care plan','Other')),
  stage text not null default 'Waiting for advance' check (stage in ('Waiting for advance','Building','Client review','Live','Closed')),
  price numeric(12,2) not null default 0 check (price >= 0),
  due date,
  owner text not null default '',
  notes text not null default ''
);
create index projects_lead_idx on public.projects (lead_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  label text not null check (length(label) between 1 and 80),
  amount numeric(12,2) not null check (amount > 0),
  due_on date,
  paid_on date,
  method text not null default '',
  reference text not null default ''
);
create index payments_project_idx on public.payments (project_id);

alter table public.ads enable row level security;
alter table public.ad_spend enable row level security;
alter table public.leads enable row level security;
alter table public.activities enable row level security;
alter table public.projects enable row level security;
alter table public.payments enable row level security;

do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.ads, public.ad_spend, public.leads, public.activities, public.projects, public.payments from %I', r);
    end if;
  end loop;
end $$;
