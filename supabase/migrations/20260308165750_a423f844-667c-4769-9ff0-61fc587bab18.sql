CREATE TABLE public.broker_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  age integer,
  -- Snapshot data
  applicants integer NOT NULL DEFAULT 1,
  salary1 numeric NOT NULL DEFAULT 0,
  salary2 numeric NOT NULL DEFAULT 0,
  deposit numeric NOT NULL DEFAULT 0,
  max_property numeric NOT NULL DEFAULT 0,
  max_mortgage numeric NOT NULL DEFAULT 0,
  monthly_payment numeric NOT NULL DEFAULT 0,
  monthly_take_home numeric NOT NULL DEFAULT 0,
  total_commitments numeric NOT NULL DEFAULT 0,
  lbtt numeric NOT NULL DEFAULT 0,
  ltv numeric NOT NULL DEFAULT 0,
  deposit_pct numeric NOT NULL DEFAULT 0,
  cash_after numeric NOT NULL DEFAULT 0,
  comfort_level text NOT NULL DEFAULT 'balanced',
  buyer_type text NOT NULL DEFAULT 'first-time',
  region text NOT NULL DEFAULT '',
  overbid_pct numeric NOT NULL DEFAULT 0,
  interest_rate numeric NOT NULL DEFAULT 4.0,
  term integer NOT NULL DEFAULT 30,
  user_id uuid
);

ALTER TABLE public.broker_leads ENABLE ROW LEVEL SECURITY;

-- Anyone can insert (no auth required - lead capture)
CREATE POLICY "Anyone can submit a broker lead"
  ON public.broker_leads FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only authenticated users can view their own leads
CREATE POLICY "Users can view their own leads"
  ON public.broker_leads FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);