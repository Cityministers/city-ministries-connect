CREATE TABLE public.member_amens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  giver_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT member_amens_pair_key UNIQUE (giver_id, member_id),
  CONSTRAINT member_amens_not_self CHECK (giver_id <> member_id)
);
CREATE INDEX member_amens_member_id_idx ON public.member_amens (member_id);

GRANT SELECT, INSERT, DELETE ON public.member_amens TO authenticated;
GRANT ALL ON public.member_amens TO service_role;
ALTER TABLE public.member_amens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see their own amens" ON public.member_amens
  FOR SELECT TO authenticated USING (giver_id = (select auth.uid()));
CREATE POLICY "Members give their own amens" ON public.member_amens
  FOR INSERT TO authenticated WITH CHECK (giver_id = (select auth.uid()));
CREATE POLICY "Members take back their own amens" ON public.member_amens
  FOR DELETE TO authenticated USING (giver_id = (select auth.uid()));

CREATE TABLE public.friend_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT friend_requests_not_self CHECK (requester_id <> recipient_id)
);
-- One tie between two members, whoever asked first.
CREATE UNIQUE INDEX friend_requests_pair_key ON public.friend_requests
  (LEAST(requester_id, recipient_id), GREATEST(requester_id, recipient_id));
CREATE INDEX friend_requests_recipient_idx ON public.friend_requests (recipient_id);
CREATE INDEX friend_requests_requester_idx ON public.friend_requests (requester_id);

-- No UPDATE for members: a request is accepted only by the server, after it checks the recipient.
GRANT SELECT, INSERT, DELETE ON public.friend_requests TO authenticated;
GRANT ALL ON public.friend_requests TO service_role;
ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see their own friend requests" ON public.friend_requests
  FOR SELECT TO authenticated
  USING (requester_id = (select auth.uid()) OR recipient_id = (select auth.uid()));
CREATE POLICY "Members ask to be friends" ON public.friend_requests
  FOR INSERT TO authenticated
  WITH CHECK (requester_id = (select auth.uid()) AND status = 'pending');
CREATE POLICY "Either member ends the tie" ON public.friend_requests
  FOR DELETE TO authenticated
  USING (requester_id = (select auth.uid()) OR recipient_id = (select auth.uid()));