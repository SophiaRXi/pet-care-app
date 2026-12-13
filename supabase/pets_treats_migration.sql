-- Run if pets already exists without saved_treats / after simplifying standard meal.

alter table public.pets
  add column if not exists saved_treats jsonb not null default '[]'::jsonb;

-- Optional: drop unused meal-type column if you added it earlier
-- alter table public.pets drop column if exists default_meal_type;
