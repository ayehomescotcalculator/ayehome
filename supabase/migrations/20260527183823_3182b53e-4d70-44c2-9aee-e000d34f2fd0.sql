ALTER TABLE public.broker_leads
  ADD COLUMN IF NOT EXISTS household_income_band TEXT,
  ALTER COLUMN salary1 SET DEFAULT 0,
  ALTER COLUMN salary2 SET DEFAULT 0;