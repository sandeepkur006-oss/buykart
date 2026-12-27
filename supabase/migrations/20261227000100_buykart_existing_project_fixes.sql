-- Additive patch for an existing Buykart Supabase project (gcunueehisacwiuwbxvy).
-- Safe to run on the live project as-is: only adds what the app is missing and
-- grants the public read access the storefront needs. Run in the Supabase SQL Editor.
--
-- What the live project already has and the app uses:
--   products (current_price, mrp, cashback_amount, ...), banners, app_settings.
-- cashback_settings is optional: when absent the app reads the same three
-- fields from app_settings.

begin;

-- ---------------------------------------------------------------------------
-- product_store_prices: public store offers for the price comparison list.
-- Currently anon/authenticated get "permission denied", so the app cannot
-- read comparison offers at all.
-- ---------------------------------------------------------------------------
grant select on table public.product_store_prices to anon, authenticated;
alter table public.product_store_prices enable row level security;

drop policy if exists "product_store_prices_public_read" on public.product_store_prices;
create policy "product_store_prices_public_read" on public.product_store_prices
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- withdrawals: real withdrawal requests (missing from the live project).
-- Users can only read their own rows; inserts happen exclusively through the
-- server-validated request_withdrawal RPC below.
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

-- Atomic, server-validated withdrawal: checks the live minimum and the
-- caller's available balance, inserts the request and deducts the balance in
-- one transaction. Direct inserts are not granted.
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
