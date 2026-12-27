-- Monthly Content Intelligence Studio V3 — Phase 1 core schema
-- Run in Supabase SQL Editor. All tenant-owned tables use organization_id + RLS.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','editor','viewer')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  industry text,
  website_url text,
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id)
);

create table if not exists public.brand_guidelines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  tone_of_voice text,
  target_audience text,
  brand_description text,
  content_pillars jsonb not null default '[]'::jsonb,
  visual_guidelines jsonb not null default '{}'::jsonb,
  prohibited_topics jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  platform text not null check (platform in ('facebook','instagram','tiktok','youtube','other')),
  account_name text,
  external_account_id text,
  connection_status text not null default 'not_connected' check (connection_status in ('not_connected','connected','expired','error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

-- Secret tokens are intentionally isolated from browser-readable tables.
-- Phase 1 does not yet write tokens here; backend encryption is required first.
create table if not exists public.social_account_secrets (
  social_account_id uuid primary key references public.social_accounts(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  access_token_ciphertext text not null,
  encryption_key_version text not null default 'v1',
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  social_account_id uuid references public.social_accounts(id) on delete set null,
  external_post_id text,
  permalink text,
  caption text,
  format text,
  published_at timestamptz,
  media_urls jsonb not null default '[]'::jsonb,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade,
  unique (social_account_id, external_post_id)
);

create table if not exists public.post_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  post_id uuid not null references public.posts(id) on delete cascade,
  captured_at timestamptz not null default now(),
  metric_period_start date,
  metric_period_end date,
  views bigint,
  reach bigint,
  impressions bigint,
  likes bigint,
  comments bigint,
  shares bigint,
  clicks bigint,
  saves bigint,
  engagement_rate numeric(12,6),
  source text not null default 'manual',
  raw_metrics jsonb not null default '{}'::jsonb,
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  report_month date not null,
  report_data jsonb not null default '{}'::jsonb,
  source text not null default 'studio',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade,
  unique (brand_id, report_month)
);

create table if not exists public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  report_id uuid references public.monthly_reports(id) on delete set null,
  model_provider text,
  model_name text,
  analysis_type text not null,
  input_snapshot jsonb not null default '{}'::jsonb,
  result jsonb not null default '{}'::jsonb,
  status text not null default 'completed' check (status in ('queued','running','completed','failed')),
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.content_ideas (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  analysis_id uuid references public.ai_analyses(id) on delete set null,
  title text not null,
  concept text,
  hook text,
  format text,
  objective text,
  pillar text,
  status text not null default 'draft' check (status in ('draft','approved','rejected','planned','produced','published')),
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.storyboards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  content_idea_id uuid references public.content_ideas(id) on delete set null,
  title text not null,
  script text,
  duration_seconds integer,
  storyboard_data jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','review','approved','produced')),
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.creative_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  storyboard_id uuid references public.storyboards(id) on delete set null,
  asset_type text not null check (asset_type in ('mockup','image','video','moodboard','document','other')),
  storage_path text,
  prompt text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.content_calendar (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  content_idea_id uuid references public.content_ideas(id) on delete set null,
  scheduled_at timestamptz,
  platform text,
  status text not null default 'planned' check (status in ('planned','in_progress','review','approved','published','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.ai_feedback (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null,
  analysis_id uuid references public.ai_analyses(id) on delete set null,
  content_idea_id uuid references public.content_ideas(id) on delete set null,
  rating smallint check (rating between 1 and 5),
  feedback_text text,
  outcome_metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid,
  provider text not null,
  model text not null,
  task_type text not null,
  input_tokens integer,
  output_tokens integer,
  estimated_cost_usd numeric(12,6),
  status text not null default 'completed',
  created_at timestamptz not null default now(),
  foreign key (organization_id, brand_id) references public.brands(organization_id, id) on delete cascade
);

create index if not exists idx_memberships_user on public.memberships(user_id);
create index if not exists idx_brands_org on public.brands(organization_id);
create index if not exists idx_posts_brand_published on public.posts(brand_id, published_at desc);
create index if not exists idx_metrics_post_captured on public.post_metrics(post_id, captured_at desc);
create index if not exists idx_reports_brand_month on public.monthly_reports(brand_id, report_month desc);
create index if not exists idx_calendar_brand_date on public.content_calendar(brand_id, scheduled_at);

create or replace function public.is_org_member(target_org uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.memberships m where m.organization_id = target_org and m.user_id = auth.uid()); $$;

create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.memberships m where m.organization_id = target_org and m.user_id = auth.uid() and m.role = any(allowed_roles)); $$;

create or replace function public.create_organization(org_name text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare new_org_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(org_name,''))) = 0 then raise exception 'Organization name is required'; end if;
  insert into public.organizations(name, created_by) values (trim(org_name), auth.uid()) returning id into new_org_id;
  insert into public.memberships(organization_id, user_id, role) values (new_org_id, auth.uid(), 'owner');
  return new_org_id;
end; $$;

-- RLS is enabled on every tenant table. No public/anon access is granted.
do $$ declare t text; begin
  foreach t in array array['profiles','organizations','memberships','brands','brand_guidelines','social_accounts','social_account_secrets','posts','post_metrics','monthly_reports','ai_analyses','content_ideas','storyboards','creative_assets','content_calendar','ai_feedback','ai_usage_logs'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "profiles_select_self" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert_self" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_self" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "organizations_select_member" on public.organizations for select to authenticated using (public.is_org_member(id));
create policy "memberships_select_org_member" on public.memberships for select to authenticated using (public.is_org_member(organization_id));
create policy "brands_select_member" on public.brands for select to authenticated using (public.is_org_member(organization_id));
create policy "brands_insert_editor" on public.brands for insert to authenticated with check (public.has_org_role(organization_id, array['owner','admin','editor']));
create policy "brands_update_editor" on public.brands for update to authenticated using (public.has_org_role(organization_id, array['owner','admin','editor'])) with check (public.has_org_role(organization_id, array['owner','admin','editor']));
create policy "brands_delete_admin" on public.brands for delete to authenticated using (public.has_org_role(organization_id, array['owner','admin']));

-- The following policies permit members to read their workspace data and owners/admins/editors to write.
-- Secret tokens intentionally have NO client policies; access them only through a secured server function.
do $$ declare t text; begin
  foreach t in array array['brand_guidelines','social_accounts','posts','post_metrics','monthly_reports','ai_analyses','content_ideas','storyboards','creative_assets','content_calendar','ai_feedback','ai_usage_logs'] loop
    execute format('create policy %I on public.%I for select to authenticated using (public.is_org_member(organization_id))', t || '_select_member', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.has_org_role(organization_id, array[''owner'',''admin'',''editor'']))', t || '_insert_editor', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.has_org_role(organization_id, array[''owner'',''admin'',''editor''])) with check (public.has_org_role(organization_id, array[''owner'',''admin'',''editor'']))', t || '_update_editor', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.has_org_role(organization_id, array[''owner'',''admin'']))', t || '_delete_admin', t);
  end loop;
end $$;

-- social_account_secrets: intentionally no policies. RLS blocks browser access.
revoke all on public.social_account_secrets from anon, authenticated;
grant execute on function public.create_organization(text) to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;
