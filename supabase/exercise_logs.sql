-- Run in the Supabase SQL editor to enable exercise logs.

create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  exercised_at timestamptz not null default now(),
  exercise_type text not null default 'walk',
  custom_type text,
  duration_minutes integer not null,
  intensity text not null default 'moderate',
  notes text,
  created_at timestamptz not null default now()
);

alter table public.exercise_logs enable row level security;

create policy "Users can read own exercise logs"
  on public.exercise_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own exercise logs"
  on public.exercise_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own exercise logs"
  on public.exercise_logs for update
  using (auth.uid() = user_id);

create policy "Users can delete own exercise logs"
  on public.exercise_logs for delete
  using (auth.uid() = user_id);
