-- Add explicit restrictive SELECT policy on mortgage_leads to make intent clear
-- Currently no SELECT policy exists, so reads are already blocked, but an explicit
-- service_role-only policy prevents accidental exposure if policies are added later.
CREATE POLICY "Service role can read mortgage leads"
ON public.mortgage_leads
FOR SELECT
TO service_role
USING (true);

-- Allow users to update their own saved quotes
CREATE POLICY "Users can update their own quotes"
ON public.saved_quotes
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);