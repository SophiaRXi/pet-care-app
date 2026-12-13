-- Run this in the Supabase SQL editor after creating your project.
-- If you already created the pets table earlier, also run pets_health_migration.sql.

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  species text not null,
  breed text not null default 'Mixed',
  weight numeric,
  weight_unit text not null default 'lbs',
  age_years numeric,
  sex text not null default 'unknown',
  is_neutered boolean,
  activity_level text not null default 'moderate',
  allergies text,
  medical_conditions text,
  medications text,
  microchip_id text,
  vet_name text,
  vet_phone text,
  last_vet_visit date,
  notes text,
  daily_calorie_target integer not null default 200,
  default_serving_cups numeric,
  default_serving_calories integer,
  saved_treats jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.pets enable row level security;

create policy "Users can read own pets"
  on public.pets for select
  using (auth.uid() = user_id);

create policy "Users can insert own pets"
  on public.pets for insert
  with check (auth.uid() = user_id);

create policy "Users can update own pets"
  on public.pets for update
  using (auth.uid() = user_id);

create policy "Users can delete own pets"
  on public.pets for delete
  using (auth.uid() = user_id);
