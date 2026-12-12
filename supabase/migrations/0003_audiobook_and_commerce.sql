-- 0003_audiobook_and_commerce.sql
-- Audiobook Chapters, Waitlist, Listening Progress, Coins/Credits Wallet,
-- Entitlements, and Payment-Provider-Agnostic Orders (Stripe / Paystack / PayPal)

create table if not exists public.audiobooks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  description text,
  cover_url text,
  status text not null default 'in_production' check (status in ('in_production', 'coming_soon', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audiobook_chapters (
  id uuid primary key default gen_random_uuid(),
  audiobook_id uuid not null references public.audiobooks(id) on delete cascade,
  chapter_number integer not null,
  title text not null,
  description text,
  duration_seconds integer,
  audio_storage_path text,
  coin_cost integer not null default 10,
  is_free_preview boolean not null default false,
  status text not null default 'in_production' check (status in ('in_production', 'coming_soon', 'published')),
  created_at timestamptz not null default now(),
  unique (audiobook_id, chapter_number)
);

create table if not exists public.audiobook_waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.user_listening_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  chapter_id uuid not null references public.audiobook_chapters(id) on delete cascade,
  position_seconds integer not null default 0,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

-- Coins / Credits Wallet
create table if not exists public.coin_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null check (reason in ('purchase', 'chapter_unlock', 'bundle_unlock', 'admin_grant', 'refund')),
  reference_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_coin_tx_user on public.coin_transactions(user_id, created_at desc);

-- Auto-create wallet when profile is created
create or replace function public.handle_new_profile_wallet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.coin_wallets (user_id, balance)
  values (new.id, 0)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_profile_created_wallet on public.profiles;
create trigger on_profile_created_wallet
  after insert on public.profiles
  for each row execute function public.handle_new_profile_wallet();

-- Products, Orders, Subscriptions & Entitlements (Stripe / Paystack / PayPal ready)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  type text not null check (type in ('book_digital', 'book_physical', 'coin_pack', 'audiobook_bundle', 'audiobook_chapter')),
  title text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD',
  coin_amount integer,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  provider text not null check (provider in ('stripe', 'paystack', 'paypal', 'manual')),
  provider_reference text,
  amount_cents integer not null,
  currency text not null default 'USD',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  shipping_address jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_type text not null check (resource_type in ('audiobook_all', 'audiobook_chapter', 'book_digital')),
  resource_id text not null,
  source_type text not null check (source_type in ('coins', 'order', 'subscription', 'admin_grant')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, resource_type, resource_id)
);

-- Seed Muted Masculinity Audiobook (In Production)
insert into public.audiobooks (slug, title, subtitle, description, cover_url, status)
values (
  'muted-masculinity',
  'Muted Masculinity',
  'Why Men Don''t Speak Up — The Official Audiobook',
  'Exclusive chapter-by-chapter audiobook edition narrated for the Chi Akomas community. Currently in production.',
  '/images/muted-masculinity-cover.jpg',
  'in_production'
)
on conflict (slug) do nothing;

-- RLS
alter table public.audiobooks enable row level security;
alter table public.audiobook_chapters enable row level security;
alter table public.audiobook_waitlist enable row level security;
alter table public.user_listening_progress enable row level security;
alter table public.coin_wallets enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.entitlements enable row level security;

create policy "Audiobooks are viewable by everyone"
  on public.audiobooks for select using (true);

create policy "Admins and creators can manage audiobooks"
  on public.audiobooks for all
  using (public.current_user_role() in ('superadmin', 'admin', 'creator'))
  with check (public.current_user_role() in ('superadmin', 'admin', 'creator'));

create policy "Audiobook chapters metadata is viewable by everyone"
  on public.audiobook_chapters for select using (true);

create policy "Admins and creators can manage chapters"
  on public.audiobook_chapters for all
  using (public.current_user_role() in ('superadmin', 'admin', 'creator'))
  with check (public.current_user_role() in ('superadmin', 'admin', 'creator'));

create policy "Anyone can join audiobook waitlist"
  on public.audiobook_waitlist for insert with check (true);

create policy "Staff can view waitlist"
  on public.audiobook_waitlist for select
  using (public.current_user_role() in ('superadmin', 'admin', 'auditor'));

create policy "Users manage their own listening progress"
  on public.user_listening_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users view their own coin wallet"
  on public.coin_wallets for select
  using (auth.uid() = user_id or public.current_user_role() in ('superadmin', 'admin', 'auditor'));

create policy "Users view their own coin transactions"
  on public.coin_transactions for select
  using (auth.uid() = user_id or public.current_user_role() in ('superadmin', 'admin', 'auditor'));

create policy "Active products are viewable by everyone"
  on public.products for select
  using (active = true or public.current_user_role() in ('superadmin', 'admin'));

create policy "Users view their own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.current_user_role() in ('superadmin', 'admin', 'auditor'));

create policy "Users view their own entitlements"
  on public.entitlements for select
  using (auth.uid() = user_id or public.current_user_role() in ('superadmin', 'admin', 'auditor'));
