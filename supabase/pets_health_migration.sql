-- Run this in the Supabase SQL editor if you already created the pets table
-- without the health-related columns.

alter table public.pets
  add column if not exists age_years numeric,
  add column if not exists sex text not null default 'unknown',
  add column if not exists is_neutered boolean,
  add column if not exists activity_level text not null default 'moderate',
  add column if not exists allergies text,
  add column if not exists medical_conditions text,
  add column if not exists medications text,
  add column if not exists microchip_id text,
  add column if not exists vet_name text,
  add column if not exists vet_phone text,
  add column if not exists last_vet_visit date,
  add column if not exists notes text;
