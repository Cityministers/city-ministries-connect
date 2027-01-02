CREATE TABLE public.profile_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  starts_at timestamptz NOT NULL,
  time_zone text NOT NULL CHECK (char_length(time_zone) <= 80),
  venue text NOT NULL DEFAULT '' CHECK (char_length(venue) <= 200),
  city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 100),
  zip text NOT NULL DEFAULT '' CHECK (char_length(zip) <= 20),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX profile_events_owner_idx ON public.profile_events (owner_id, starts_at);
GRANT SELECT, INSERT, DELETE ON public.profile_events TO authenticated;
GRANT ALL ON public.profile_events TO service_role;
ALTER TABLE public.profile_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own personal events" ON public.profile_events FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
CREATE POLICY "Members add their own personal events" ON public.profile_events FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()) AND status = 'active');
CREATE POLICY "Members delete their own personal events" ON public.profile_events FOR DELETE TO authenticated USING (owner_id = (SELECT auth.uid()));