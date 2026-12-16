-- Creates the expenses table (if missing) and links vet visit costs.
-- Prerequisites: public.pets and public.vet_visits (from pets.sql + care_logs.sql).
-- Safe to re-run.

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  category text not null check (category in ('large', 'daily')),
  title text not null,
  amount numeric not null,
  expense_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'expenses' and policyname = 'Users can read own expenses'
  ) then
    create policy "Users can read own expenses"
      on public.expenses for select
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'expenses' and policyname = 'Users can insert own expenses'
  ) then
    create policy "Users can insert own expenses"
      on public.expenses for insert
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'expenses' and policyname = 'Users can update own expenses'
  ) then
    create policy "Users can update own expenses"
      on public.expenses for update
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'expenses' and policyname = 'Users can delete own expenses'
  ) then
    create policy "Users can delete own expenses"
      on public.expenses for delete
      using (auth.uid() = user_id);
  end if;
end $$;

alter table public.expenses
  add column if not exists vet_visit_id uuid references public.vet_visits(id) on delete cascade;
