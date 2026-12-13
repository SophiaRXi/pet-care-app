-- Run if pets already exists without standard-serving columns.

alter table public.pets
  add column if not exists default_serving_cups numeric,
  add column if not exists default_meal_type text default 'breakfast',
  add column if not exists default_serving_calories integer;
