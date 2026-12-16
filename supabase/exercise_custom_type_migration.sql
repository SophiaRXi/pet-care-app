-- Run in the Supabase SQL editor if exercise_logs already exists.

alter table public.exercise_logs
  add column if not exists custom_type text;
