-- Run if feeding_logs already exists without food/treat note columns.

alter table public.feeding_logs
  add column if not exists food_note text,
  add column if not exists treat_name text;
