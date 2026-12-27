-- Buykart core catalog, cashback and payout tables.
-- Public catalog tables are read-only for the app; writes happen via service role / admin panel.

begin;

-- ---------------------------------------------------------------------------
-- products: real catalog rows shown across Home, Search, Deals and Wishlist.
-- Rows with price <= 0 or an empty title are ignored by the app.
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  brand text,
  category text,
  audience text not null default 'All',
  description text,
  image_url text,
  mrp numeric(12, 2) not null default 0,
  price numeric(12, 2) not null default 0,
  rating numeric(3, 2) not null default 0,
  reviews integer not null default 0,
  store_name text,
  affiliate_url text,
  tags text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_created_at_idx on public.products (created_at desc);

alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant all on public.products to service_role;

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- product_store_prices: per-store offers used for the price comparison list.
-- ---------------------------------------------------------------------------
create table if not exists public.product_store_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  store_name text not null,
  price numeric(12, 2) not null check (price > 0),
  mrp numeric(12, 2) not null default 0,
  cashback_amount numeric(12, 2) not null default 0,
  cashback_rate numeric(5, 2) not null default 0,
  affiliate_url text,
  in_stock boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists product_store_prices_product_idx on public.product_store_prices (product_id);

alter table public.product_store_prices enable row level security;
revoke all on public.product_store_prices from anon, authenticated;
grant select on public.product_store_prices to anon, authenticated;
grant all on public.product_store_prices to service_role;

drop policy if exists "product_store_prices_public_read" on public.product_store_prices;
create policy "product_store_prices_public_read" on public.product_store_prices
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- cashback_settings: single-row configuration for the 40% rule + minimums.
-- ---------------------------------------------------------------------------
create table if not exists public.cashback_settings (
  id integer primary key default 1 check (id = 1),
  user_cashback_percentage numeric(5, 2) not null default 40 check (user_cashback_percentage > 0 and user_cashback_percentage <= 100),
  min_order_for_cashback numeric(12, 2) not null default 1000 check (min_order_for_cashback >= 0),
  min_withdrawal_amount numeric(12, 2) not null default 250 check (min_withdrawal_amount > 0),
  updated_at timestamptz not null default now()
);

insert into public.cashback_settings (id, user_cashback_percentage, min_order_for_cashback, min_withdrawal_amount)
values (1, 40, 1000, 250)
on conflict (id) do nothing;

alter table public.cashback_settings enable row level security;
revoke all on public.cashback_settings from anon, authenticated;
grant select on public.cashback_settings to anon, authenticated;
grant all on public.cashback_settings to service_role;

drop policy if exists "cashback_settings_public_read" on public.cashback_settings;
create policy "cashback_settings_public_read" on public.cashback_settings
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- withdrawals: real withdrawal requests. Users can only read/insert their own
-- rows, and can never self-assign any status other than 'processing'.
-- ---------------------------------------------------------------------------
create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null check (method in ('gpay_upi', 'phonepe_paytm', 'bank_transfer', 'gift_voucher')),
  payout_details jsonb not null default '{}'::jsonb,
  status text not null default 'processing' check (status in ('processing', 'completed', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists withdrawals_user_idx on public.withdrawals (user_id, created_at desc);

alter table public.withdrawals enable row level security;
revoke all on public.withdrawals from anon, authenticated;
grant select on public.withdrawals to authenticated;
grant all on public.withdrawals to service_role;

drop policy if exists "withdrawals_select_own" on public.withdrawals;
create policy "withdrawals_select_own" on public.withdrawals
  for select to authenticated using (auth.uid() = user_id);

-- Atomic, server-validated withdrawal: checks the live minimum from
-- cashback_settings and the caller's available balance, inserts the request
-- and deducts the balance in one transaction. Direct inserts are not granted,
-- so clients can never forge amounts, statuses or balances.
create or replace function public.request_withdrawal(
  p_amount numeric,
  p_method text,
  p_payout_details jsonb
)
returns public.withdrawals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_min numeric;
  v_available numeric;
  v_withdrawal public.withdrawals;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
    raise exception 'INVALID_AMOUNT' using errcode = '22023';
  end if;

  if p_method is null or p_method not in ('gpay_upi', 'phonepe_paytm', 'bank_transfer', 'gift_voucher') then
    raise exception 'INVALID_METHOD' using errcode = '22023';
  end if;

  if p_payout_details is null or jsonb_typeof(p_payout_details) <> 'object' then
    raise exception 'INVALID_PAYOUT_DETAILS' using errcode = '22023';
  end if;

  select min_withdrawal_amount into v_min from public.cashback_settings where id = 1;
  if v_min is null then
    v_min := 250;
  end if;
  if p_amount < v_min then
    raise exception 'BELOW_MINIMUM' using errcode = '22023';
  end if;

  select coalesce((raw_user_meta_data -> 'buykart' ->> 'walletAvailable')::numeric, 0)
    into v_available
    from auth.users
   where id = v_user_id
     for update;

  if v_available is null then
    v_available := 0;
  end if;
  if p_amount > v_available then
    raise exception 'INSUFFICIENT_BALANCE' using errcode = '22023';
  end if;

  insert into public.withdrawals (user_id, amount, method, payout_details, status)
  values (v_user_id, round(p_amount, 2), p_method, p_payout_details, 'processing')
  returning * into v_withdrawal;

  update auth.users
     set raw_user_meta_data = jsonb_set(
           coalesce(raw_user_meta_data, '{}'::jsonb),
           '{buykart}',
           jsonb_set(
             coalesce(raw_user_meta_data -> 'buykart', '{}'::jsonb),
             '{walletAvailable}',
             to_jsonb(greatest(0, round(v_available - p_amount, 2)))
           ),
           true
         )
   where id = v_user_id;

  return v_withdrawal;
end;
$$;

revoke all on function public.request_withdrawal(numeric, text, jsonb) from public, anon;
grant execute on function public.request_withdrawal(numeric, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- banners + app_settings: existing home banner and app settings sources.
-- ---------------------------------------------------------------------------
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  image_url text,
  banner_type text not null default 'hero',
  category_name text,
  target_link text,
  link_url text,
  placement text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.banners enable row level security;
revoke all on public.banners from anon, authenticated;
grant select on public.banners to anon, authenticated;
grant all on public.banners to service_role;

drop policy if exists "banners_public_read" on public.banners;
create policy "banners_public_read" on public.banners
  for select to anon, authenticated using (true);

create table if not exists public.app_settings (
  id integer primary key default 1,
  app_name text not null default 'Buykart',
  app_tagline text not null default 'Compare Smarter, Save Bigger!',
  app_logo_url text,
  min_order_for_cashback numeric(12, 2) not null default 1000,
  user_cashback_percentage numeric(5, 2) not null default 40,
  min_withdrawal_amount numeric(12, 2) not null default 250,
  instagram_url text,
  telegram_url text,
  youtube_url text,
  twitter_url text,
  facebook_url text,
  linkedin_url text,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id, app_name, app_tagline)
values (1, 'Buykart', 'Compare Smarter, Save Bigger!')
on conflict (id) do nothing;

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant all on public.app_settings to service_role;

drop policy if exists "app_settings_public_read" on public.app_settings;
create policy "app_settings_public_read" on public.app_settings
  for select to anon, authenticated using (true);

commit;

notify pgrst, 'reload schema';
