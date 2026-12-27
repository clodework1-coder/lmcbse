-- =====================================================================
-- LastMinuteCBSE — 24/7 Manual UPI Verification, Multi-Role Admin RBAC,
-- Real-Time Pings & Private PDF Delivery Schema
-- Run this entire script in your Supabase project's SQL Editor.
-- =====================================================================

create extension if not exists pgcrypto;

-- 1. Admin users with two strict roles: 'super_admin' (Owner) & 'verifier' (Team)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null default 'verifier' check (role in ('super_admin', 'verifier')),
  active boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 2. Store & payment settings (single row id = 1, 24/7 submissions)
-- live_payments_enabled defaults to FALSE until seller confirms business QR approval.
create table if not exists public.store_settings (
  id integer primary key check (id = 1),
  verification_eta text not null default '15–30 minutes',
  live_payments_enabled boolean not null default false,
  upi_id text not null default '',
  upi_recipient_name text not null default '',
  upi_qr_image_url text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

insert into public.store_settings (id, verification_eta, live_payments_enabled, upi_id, upi_recipient_name, upi_qr_image_url)
values (1, '15–30 minutes', false, '9138123454@fam', 'Bhargav Bhargav', '/images/upi-qr.png')
on conflict (id) do nothing;

alter table public.store_settings enable row level security;

drop policy if exists "Super admins can read store settings" on public.store_settings;
create policy "Super admins can read store settings"
  on public.store_settings
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = auth.uid() and role = 'super_admin' and active = true
    )
  );

-- 3. Products catalog (Super Admin manages pricing & active state)
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  title text not null,
  checkout_title text not null,
  subtitle text not null,
  metadata text not null,
  chapters integer not null check (chapters > 0),
  pages integer not null check (pages > 0),
  language text not null default 'English',
  payment_type text not null default 'One-time payment',
  description text not null,
  highlights jsonb not null default '[]'::jsonb,
  price_inr integer not null check (price_inr > 0),
  storage_path text not null,
  download_filename text not null,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

insert into public.products (
  id, slug, title, checkout_title, subtitle, metadata,
  chapters, pages, language, payment_type, description, highlights,
  price_inr, storage_path, download_filename, active
) values (
  'bst-class-12-2027',
  'business-studies-class-12-2027',
  'Business Studies',
  'Business Studies Revision Pack 2027',
  'Class 12 • Boards 2027',
  '12 Chapters • 40 Pages • PDF',
  12,
  40,
  'English',
  'One-time payment',
  'Prepare smarter for CBSE Boards 2027! Get a complete 40-page Business Studies revision pack designed for Class 12 students.',
  '["All 12 Chapters","24 Important Questions with Answers","12 Adapted Previous Year Questions","12 Solved Case Studies","36 MCQs with Explanations","12 Quick Revision Sheets","10 Marks Practice Test","Easy English Language"]'::jsonb,
  49,
  'LastMinuteCBSE-BST-2027.pdf',
  'LastMinuteCBSE-BST-2027.pdf',
  true
)
on conflict (id) do nothing;

alter table public.products enable row level security;

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products
  for select
  to anon, authenticated
  using (active = true);

-- 4. Orders table (STRICTLY PRIVATE — zero public read or write policies!)
-- Verifiers NEVER query this table directly from the browser; API routes strip
-- customer_email and revenue data before returning responses to verifiers.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  product_id text not null references public.products(id),
  product_title text not null,
  customer_name text not null,
  customer_email text not null,
  utr text not null unique,
  amount_inr integer not null check (amount_inr > 0),
  status text not null default 'pending_verification'
    check (status in ('pending_verification', 'verified', 'rejected')),
  delivery_status text not null default 'not_sent'
    check (delivery_status in ('not_sent', 'sending', 'sent', 'failed')),
  admin_note text,
  verified_at timestamptz,
  verified_by uuid references auth.users(id),
  verified_by_name text,
  verified_by_role text,
  rejected_at timestamptz,
  rejected_by uuid references auth.users(id),
  rejected_by_name text,
  rejected_by_role text,
  processing_seconds integer,
  delivered_at timestamptz,
  delivery_attempts integer not null default 0,
  last_delivery_error text,
  resend_email_id text,
  download_token_hash text,
  download_token_expires_at timestamptz,
  download_count integer not null default 0,
  last_downloaded_at timestamptz,
  client_ip_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status_created_at
  on public.orders (status, created_at desc);

create index if not exists idx_orders_created_at
  on public.orders (created_at desc);

create index if not exists idx_orders_customer_email
  on public.orders (lower(customer_email));

alter table public.orders enable row level security;

-- Only active super_admins may read orders directly; all mutations & verifier reads
-- go exclusively through server-side API routes with strict RBAC & atomic locking.
drop policy if exists "Super admins can read orders" on public.orders;
create policy "Super admins can read orders"
  on public.orders
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = auth.uid() and role = 'super_admin' and active = true
    )
  );

-- 5. Zero-PII real-time invalidation ping table (safe for both roles to subscribe)
create table if not exists public.order_pings (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  created_at timestamptz not null default now()
);

alter table public.order_pings enable row level security;

drop policy if exists "Active admins can read order pings" on public.order_pings;
create policy "Active admins can read order pings"
  on public.order_pings
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = auth.uid() and active = true
    )
  );

create or replace function public.emit_order_ping()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.order_pings (order_id, status)
  values (new.id, new.status);
  return new;
end;
$$;

drop trigger if exists trg_orders_emit_ping on public.orders;
create trigger trg_orders_emit_ping
  after insert or update of status, delivery_status on public.orders
  for each row execute function public.emit_order_ping();

-- Enable Supabase Realtime on order_pings (zero PII payload)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'order_pings'
  ) then
    alter publication supabase_realtime add table public.order_pings;
  end if;
exception when others then
  null;
end $$;

-- 6. Order audit trail
create table if not exists public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  event_type text not null,
  actor_user_id uuid references auth.users(id),
  actor_name text,
  actor_role text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_events_order_id
  on public.order_events (order_id, created_at desc);

alter table public.order_events enable row level security;

drop policy if exists "Super admins can read order events" on public.order_events;
create policy "Super admins can read order events"
  on public.order_events
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = auth.uid() and role = 'super_admin' and active = true
    )
  );

-- 7. Serverless-safe rate limiting table & atomic RPC
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  request_count integer not null default 0
);

alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limits%rowtype;
begin
  select * into v_row
  from public.rate_limits
  where key = p_key
  for update;

  if not found then
    insert into public.rate_limits (key, window_start, request_count)
    values (p_key, v_now, 1);
    return true;
  end if;

  if v_now >= v_row.window_start + make_interval(secs => p_window_seconds) then
    update public.rate_limits
    set window_start = v_now, request_count = 1
    where key = p_key;
    return true;
  end if;

  if v_row.request_count >= p_max_requests then
    return false;
  end if;

  update public.rate_limits
  set request_count = request_count + 1
  where key = p_key;
  return true;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- 8. Updated_at triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_admin_users_updated_at on public.admin_users;
create trigger trg_admin_users_updated_at
  before update on public.admin_users
  for each row execute function public.set_updated_at();

-- 9. Storage buckets
-- 'revision-pdfs': STRICTLY PRIVATE for paid PDFs (signed URLs generated server-side only)
insert into storage.buckets (id, name, public)
values ('revision-pdfs', 'revision-pdfs', false)
on conflict (id) do update set public = false;

-- 'store-assets': Public read ONLY for unmodified business UPI QR image uploaded by Super Admin
insert into storage.buckets (id, name, public)
values ('store-assets', 'store-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can read store assets" on storage.objects;
create policy "Public can read store assets"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'store-assets');

-- 10. Bootstrap your FIRST Super Admin (Owner) after creating your user in
-- Supabase Dashboard -> Authentication -> Users -> Add user:
--
-- insert into public.admin_users (user_id, email, display_name, role, active)
-- values ('YOUR-AUTH-USER-UUID', 'owner@example.com', 'Owner', 'super_admin', true)
-- on conflict (user_id) do update set role = 'super_admin', active = true;
