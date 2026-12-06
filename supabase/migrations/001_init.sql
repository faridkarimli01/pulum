-- Pulum — ilkin sxem: cədvəllər + Row Level Security
-- Supabase SQL Editor-da işə salın.

create extension if not exists "pgcrypto";

-- Əməliyyatlar (gəlir / xərc)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14,2) not null check (amount > 0),
  category text not null,
  note text,
  date date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);

-- Aylıq büdcə limitləri (AZN)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  category text not null,
  limit_amount numeric(14,2) not null check (limit_amount >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, month, category)
);

-- Kreditlər və borclar
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('bank', 'borrowed', 'lent')),
  title text not null,
  counterparty text,
  principal numeric(14,2) not null check (principal > 0),
  annual_rate numeric(6,3) not null default 0 check (annual_rate >= 0),
  term_months int check (term_months is null or term_months > 0),
  monthly_payment numeric(14,2),
  start_date date not null default current_date,
  payment_day int check (payment_day is null or payment_day between 1 and 31),
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now()
);

-- Kredit / borc ödənişləri
create table if not exists public.loan_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loan_id uuid not null references public.loans(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  paid_at date not null default current_date,
  note text,
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists loan_payments_loan_idx on public.loan_payments (loan_id, paid_at desc);

-- RLS: hər istifadəçi yalnız öz sətirlərini görür
alter table public.transactions  enable row level security;
alter table public.budgets       enable row level security;
alter table public.loans         enable row level security;
alter table public.loan_payments enable row level security;

do $$
declare t text;
begin
  foreach t in array array['transactions', 'budgets', 'loans', 'loan_payments'] loop
    execute format('drop policy if exists "own_rows" on public.%I', t);
    execute format(
      'create policy "own_rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t
    );
  end loop;
end $$;
