-- NOBI business growth suite: owner-scoped CRM, content, social, finance and goals.
create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  platform text not null check (platform in ('Instagram','TikTok')),
  handle text not null,
  connection_status text not null default 'not_connected' check (connection_status in ('not_connected','pending','connected','error')),
  external_account_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, project_id, platform, handle)
);
create table if not exists public.social_metrics (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  social_account_id uuid references public.social_accounts(id) on delete set null,
  platform text not null check (platform in ('Instagram','TikTok')),
  metric_date date not null,
  views bigint,
  reach bigint,
  engagements bigint,
  followers bigint,
  profile_visits bigint,
  link_clicks bigint,
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  unique(owner_id, project_id, platform, metric_date, source)
);
create table if not exists public.marketing_content (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  platform text not null default 'Instagram' check (platform in ('Instagram','TikTok')),
  title text not null,
  body text not null default '',
  content_type text not null default 'post',
  status text not null default 'idea' check (status in ('idea','draft','scheduled','published','cancelled')),
  scheduled_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.crm_contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  full_name text not null,
  contact text,
  source text,
  stage text not null default 'new' check (stage in ('new','interested','negotiation','won','lost')),
  notes text not null default '',
  next_follow_up_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  amount numeric(14,2) not null check (amount > 0),
  entry_type text not null check (entry_type in ('income','expense')),
  notes text not null default '',
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);
create table if not exists public.business_goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  target_value numeric(14,2) not null check (target_value > 0),
  current_value numeric(14,2) not null default 0 check (current_value >= 0),
  unit text not null default 'مرة',
  due_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists social_accounts_project_idx on public.social_accounts(owner_id, project_id);
create index if not exists social_metrics_project_date_idx on public.social_metrics(owner_id, project_id, metric_date desc);
create index if not exists marketing_content_project_schedule_idx on public.marketing_content(owner_id, project_id, scheduled_at);
create index if not exists crm_contacts_project_stage_idx on public.crm_contacts(owner_id, project_id, stage);
create index if not exists finance_entries_project_date_idx on public.finance_entries(owner_id, project_id, occurred_on desc);
create index if not exists business_goals_project_idx on public.business_goals(owner_id, project_id);

alter table public.social_accounts enable row level security;
alter table public.social_metrics enable row level security;
alter table public.marketing_content enable row level security;
alter table public.crm_contacts enable row level security;
alter table public.finance_entries enable row level security;
alter table public.business_goals enable row level security;

grant select, insert, update, delete on public.social_accounts, public.social_metrics, public.marketing_content, public.crm_contacts, public.finance_entries, public.business_goals to authenticated;

do $$
declare tbl text;
begin
  foreach tbl in array array['social_accounts','social_metrics','marketing_content','crm_contacts','finance_entries','business_goals'] loop
    execute format('drop policy if exists "Owners manage own %1$s" on public.%1$I', tbl);
    execute format('create policy "Owners manage own %1$s" on public.%1$I for all to authenticated using ((select auth.uid()) = owner_id and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))) with check ((select auth.uid()) = owner_id and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())))', tbl);
  end loop;
end $$;
