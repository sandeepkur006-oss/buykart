-- Buykart launch updates for the existing Supabase project (gcunueehisacwiuwbxvy).
-- Additive and safe to re-run. Apply in the Supabase SQL Editor before launch.
--
-- Makes every storefront setting Admin-Panel controlled:
--   * app_settings  : branding, social URLs, cashback split + minimums
--   * cashback_settings : canonical commission_share_percent / min_order_amount / min_withdrawal_amount
--   * banners / products / product_store_prices / partner_stores : public read access
--   * app_notifications : announcements shown in the header Notifications drawer
--   * feedback          : Help & Feedback messages from the Profile screen
--   * withdrawals       : live Admin statuses Processing / Approved / Paid / Rejected

begin;

-- ---------------------------------------------------------------------------
-- app_settings: branding + social columns read by Splash / Header / Footer.
-- ---------------------------------------------------------------------------
alter table public.app_settings add column if not exists app_logo_url text;
alter table public.app_settings add column if not exists logo_url text;
alter table public.app_settings add column if not exists app_tagline text;
alter table public.app_settings add column if not exists tagline text;
alter table public.app_settings add column if not exists facebook_url text;
alter table public.app_settings add column if not exists instagram_url text;
alter table public.app_settings add column if not exists telegram_url text;
alter table public.app_settings add column if not exists twitter_url text;
alter table public.app_settings add column if not exists linkedin_url text;
alter table public.app_settings add column if not exists youtube_url text;
alter table public.app_settings add column if not exists user_cashback_percentage numeric(5, 2);
alter table public.app_settings add column if not exists min_order_for_cashback numeric(12, 2);
alter table public.app_settings add column if not exists min_withdrawal_amount numeric(12, 2);
alter table public.app_settings add column if not exists commission_share_percent numeric(5, 2);
alter table public.app_settings add column if not exists min_order_amount numeric(12, 2);

grant select on table public.app_settings to anon, authenticated;
alter table public.app_settings enable row level security;
drop policy if exists "app_settings_public_read" on public.app_settings;
create policy "app_settings_public_read" on public.app_settings
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- cashback_settings: 40% commission share + ₹1,000 order minimum + ₹250
-- withdrawal minimum, live-editable from the Admin Panel.
-- ---------------------------------------------------------------------------
create table if not exists public.cashback_settings (
  id integer primary key default 1 check (id = 1),
  commission_share_percent numeric(5, 2) not null default 40 check (commission_share_percent > 0 and commission_share_percent <= 100),
  min_order_amount numeric(12, 2) not null default 1000 check (min_order_amount >= 0),
  min_withdrawal_amount numeric(12, 2) not null default 250 check (min_withdrawal_amount > 0),
  updated_at timestamptz not null default now()
);

-- Support projects that used the earlier column names as well. Added without a
-- default so existing legacy values survive the backfill below.
alter table public.cashback_settings add column if not exists commission_share_percent numeric(5, 2);
alter table public.cashback_settings add column if not exists min_order_amount numeric(12, 2);
alter table public.cashback_settings add column if not exists min_withdrawal_amount numeric(12, 2);
alter table public.cashback_settings add column if not exists user_cashback_percentage numeric(5, 2);
alter table public.cashback_settings add column if not exists min_order_for_cashback numeric(12, 2);

insert into public.cashback_settings (id) values (1) on conflict (id) do nothing;

update public.cashback_settings c
   set commission_share_percent = coalesce(c.commission_share_percent, c.user_cashback_percentage, s.user_cashback_percentage, 40),
       min_order_amount = coalesce(c.min_order_amount, c.min_order_for_cashback, s.min_order_for_cashback, s.min_order_amount, 1000),
       min_withdrawal_amount = coalesce(c.min_withdrawal_amount, s.min_withdrawal_amount, 250)
  from public.app_settings s
 where c.id = 1 and s.id = 1;

grant select on table public.cashback_settings to anon, authenticated;
alter table public.cashback_settings enable row level security;
drop policy if exists "cashback_settings_public_read" on public.cashback_settings;
create policy "cashback_settings_public_read" on public.cashback_settings
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- partner_stores: Smart Cashback Vault tiles (logos, rates, affiliate links).
-- ---------------------------------------------------------------------------
grant select on table public.partner_stores to anon, authenticated;
alter table public.partner_stores enable row level security;
drop policy if exists "partner_stores_public_read" on public.partner_stores;
create policy "partner_stores_public_read" on public.partner_stores
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- products + banners + product_store_prices: public catalog read access.
-- Write access stays with the Admin Panel / service role.
-- ---------------------------------------------------------------------------
grant select on table public.products to anon, authenticated;
alter table public.products enable row level security;
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select to anon, authenticated using (true);

grant select on table public.banners to anon, authenticated;
alter table public.banners enable row level security;
drop policy if exists "banners_public_read" on public.banners;
create policy "banners_public_read" on public.banners
  for select to anon, authenticated using (true);

grant select on table public.product_store_prices to anon, authenticated;
alter table public.product_store_prices enable row level security;
drop policy if exists "product_store_prices_public_read" on public.product_store_prices;
create policy "product_store_prices_public_read" on public.product_store_prices
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- app_notifications: Admin Panel announcements for the Notifications drawer.
-- (The live project stores announcements here; the app also reads a
--  `notifications` table when present.)
-- ---------------------------------------------------------------------------
create table if not exists public.app_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text,
  promo_link text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

grant select on table public.app_notifications to anon, authenticated;
alter table public.app_notifications enable row level security;
drop policy if exists "app_notifications_public_read" on public.app_notifications;
create policy "app_notifications_public_read" on public.app_notifications
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- feedback: messages submitted from the Profile Help & Feedback box.
-- Users can insert only their own messages with status 'New'.
-- ---------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null default '',
  message text not null check (char_length(trim(message)) between 3 and 1000),
  status text not null default 'New',
  created_at timestamptz not null default now()
);

create index if not exists feedback_created_at_idx on public.feedback (created_at desc);

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to authenticated;
grant select on public.feedback to authenticated;
grant all on public.feedback to service_role;

drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own" on public.feedback
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and lower(user_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and status = 'New'
  );

drop policy if exists "feedback_select_own" on public.feedback;
create policy "feedback_select_own" on public.feedback
  for select to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- withdrawals: live Admin Panel statuses Processing / Approved / Paid / Rejected.
-- ---------------------------------------------------------------------------
create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null check (method in ('gpay_upi', 'phonepe_paytm', 'bank_transfer', 'gift_voucher')),
  payout_details jsonb not null default '{}'::jsonb,
  status text not null default 'processing',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists withdrawals_user_idx on public.withdrawals (user_id, created_at desc);

alter table public.withdrawals drop constraint if exists withdrawals_status_check;
update public.withdrawals set status = 'paid' where status = 'completed';
alter table public.withdrawals
  add constraint withdrawals_status_check check (status in ('processing', 'approved', 'paid', 'rejected'));
alter table public.withdrawals alter column status set default 'processing';

alter table public.withdrawals enable row level security;
revoke all on public.withdrawals from anon, authenticated;
grant select on public.withdrawals to authenticated;
grant all on public.withdrawals to service_role;

drop policy if exists "withdrawals_select_own" on public.withdrawals;
create policy "withdrawals_select_own" on public.withdrawals
  for select to authenticated using (auth.uid() = user_id);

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
    select min_withdrawal_amount into v_min from public.app_settings where id = 1;
  end if;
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

commit;

notify pgrst, 'reload schema';
