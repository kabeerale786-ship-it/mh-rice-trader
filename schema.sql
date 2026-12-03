-- M.H Rice Trader database schema. Inventory quantities are stored in KG.
create extension if not exists pgcrypto;
create type public.app_role as enum ('admin','accountant','salesperson');
create type public.party_type as enum ('customer','supplier','both');
create type public.txn_type as enum ('purchase','sale');
create type public.cash_direction as enum ('receipt','payment');
create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text not null, role public.app_role not null default 'salesperson', created_at timestamptz not null default now());
create table public.parties (id uuid primary key default gen_random_uuid(), name text not null, party_type public.party_type not null, phone text, address text, opening_balance numeric(14,2) not null default 0, created_at timestamptz not null default now());
create table public.rice_products (id uuid primary key default gen_random_uuid(), name text not null unique, variety text, active boolean not null default true, created_at timestamptz not null default now());
create table public.transactions (id uuid primary key default gen_random_uuid(), txn_type public.txn_type not null, invoice_no text not null unique, party_id uuid not null references public.parties(id), txn_date date not null default current_date, total_amount numeric(14,2) not null check(total_amount>=0), paid_amount numeric(14,2) not null default 0 check(paid_amount>=0), notes text, created_by uuid references auth.users(id), created_at timestamptz not null default now(), check(paid_amount<=total_amount));
create table public.transaction_items (id uuid primary key default gen_random_uuid(), transaction_id uuid not null references public.transactions(id) on delete cascade, product_id uuid not null references public.rice_products(id), quantity_kg numeric(14,3) not null check(quantity_kg>0), rate_per_kg numeric(14,4) not null check(rate_per_kg>=0), line_total numeric(14,2) generated always as (round(quantity_kg*rate_per_kg,2)) stored);
create table public.cash_accounts (id uuid primary key default gen_random_uuid(), name text not null, account_type text not null check(account_type in ('cash','bank')), opening_balance numeric(14,2) not null default 0);
create table public.cash_entries (id uuid primary key default gen_random_uuid(), account_id uuid not null references public.cash_accounts(id), direction public.cash_direction not null, amount numeric(14,2) not null check(amount>0), entry_date date not null default current_date, party_id uuid references public.parties(id), transaction_id uuid references public.transactions(id), description text, created_by uuid references auth.users(id), created_at timestamptz not null default now());
create index transactions_date_idx on public.transactions(txn_date desc);
create index transactions_party_idx on public.transactions(party_id);
create index cash_entries_date_idx on public.cash_entries(entry_date desc);
-- Stock ledger is derived from transaction items: purchases add KG; sales subtract KG.
create view public.stock_by_product as select p.id as product_id,p.name,coalesce(sum(case when t.txn_type='purchase' then i.quantity_kg when t.txn_type='sale' then -i.quantity_kg else 0 end),0)::numeric(14,3) as stock_kg from public.rice_products p left join public.transaction_items i on i.product_id=p.id left join public.transactions t on t.id=i.transaction_id group by p.id,p.name;
create view public.party_balances as select p.id,p.name,p.party_type,p.opening_balance + coalesce(sum(case when t.txn_type='sale' then t.total_amount-t.paid_amount when t.txn_type='purchase' then -(t.total_amount-t.paid_amount) else 0 end),0) as net_balance from public.parties p left join public.transactions t on t.party_id=p.id group by p.id,p.name,p.party_type,p.opening_balance;
-- Enable RLS. Access is restricted to authenticated team members; role-based policies can be refined as staff workflows are finalized.
alter table public.profiles enable row level security;
alter table public.parties enable row level security;
alter table public.rice_products enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.cash_accounts enable row level security;
alter table public.cash_entries enable row level security;
create policy "team read profiles" on public.profiles for select to authenticated using (true);
create policy "users read own profile" on public.profiles for select to authenticated using (id=auth.uid());
create policy "authenticated team access parties" on public.parties for all to authenticated using (true) with check (true);
create policy "authenticated team access products" on public.rice_products for all to authenticated using (true) with check (true);
create policy "authenticated team access transactions" on public.transactions for all to authenticated using (true) with check (true);
create policy "authenticated team access items" on public.transaction_items for all to authenticated using (true) with check (true);
create policy "authenticated team access cash accounts" on public.cash_accounts for all to authenticated using (true) with check (true);
create policy "authenticated team access cash entries" on public.cash_entries for all to authenticated using (true) with check (true);
