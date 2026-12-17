-- Run in the Supabase SQL editor to enable customizable care activities
-- (grooming, baths, tank cleaning, and anything else you name).

create table if not exists public.care_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.care_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid not null references public.pets(id) on delete cascade,
  task_id uuid references public.care_tasks(id) on delete set null,
  title text not null,
  done_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.care_tasks enable row level security;
alter table public.care_logs enable row level security;

create policy "Users can read own care tasks"
  on public.care_tasks for select
  using (auth.uid() = user_id);

create policy "Users can insert own care tasks"
  on public.care_tasks for insert
  with check (auth.uid() = user_id);

create policy "Users can update own care tasks"
  on public.care_tasks for update
  using (auth.uid() = user_id);

create policy "Users can delete own care tasks"
  on public.care_tasks for delete
  using (auth.uid() = user_id);

create policy "Users can read own care logs"
  on public.care_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own care logs"
  on public.care_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own care logs"
  on public.care_logs for update
  using (auth.uid() = user_id);

create policy "Users can delete own care logs"
  on public.care_logs for delete
  using (auth.uid() = user_id);
