-- Run in the Supabase SQL editor to enable feeding logs and vet visits.

create table if not exists public.feeding_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  fed_at timestamptz not null default now(),
  meal_type text not null default 'custom',
  amount_cups numeric,
  calories integer,
  food_note text,
  treat_name text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.vet_visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  visit_date date not null,
  reason text,
  diagnosis text,
  treatments text,
  next_visit_date date,
  cost numeric,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.feeding_logs enable row level security;
alter table public.vet_visits enable row level security;

create policy "Users can read own feeding logs"
  on public.feeding_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own feeding logs"
  on public.feeding_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own feeding logs"
  on public.feeding_logs for update
  using (auth.uid() = user_id);

create policy "Users can delete own feeding logs"
  on public.feeding_logs for delete
  using (auth.uid() = user_id);

create policy "Users can read own vet visits"
  on public.vet_visits for select
  using (auth.uid() = user_id);

create policy "Users can insert own vet visits"
  on public.vet_visits for insert
  with check (auth.uid() = user_id);

create policy "Users can update own vet visits"
  on public.vet_visits for update
  using (auth.uid() = user_id);

create policy "Users can delete own vet visits"
  on public.vet_visits for delete
  using (auth.uid() = user_id);
