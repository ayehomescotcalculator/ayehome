-- Create saved quotes table
CREATE TABLE public.saved_quotes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_type TEXT NOT NULL DEFAULT 'first-time',
  applicants INTEGER NOT NULL DEFAULT 1,
  salary1 NUMERIC NOT NULL DEFAULT 0,
  salary2 NUMERIC NOT NULL DEFAULT 0,
  deposit NUMERIC NOT NULL DEFAULT 0,
  comfort_level TEXT NOT NULL DEFAULT 'balanced',
  max_property NUMERIC NOT NULL DEFAULT 0,
  monthly_payment NUMERIC NOT NULL DEFAULT 0,
  lbtt NUMERIC NOT NULL DEFAULT 0,
  monthly_take_home NUMERIC NOT NULL DEFAULT 0,
  cash_buffer NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.saved_quotes ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own quotes"
  ON public.saved_quotes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own quotes"
  ON public.saved_quotes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own quotes"
  ON public.saved_quotes FOR DELETE
  USING (auth.uid() = user_id);

-- Timestamp trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_saved_quotes_updated_at
  BEFORE UPDATE ON public.saved_quotes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();