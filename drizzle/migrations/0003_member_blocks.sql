CREATE TABLE public.member_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hidden_name boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT member_blocks_pair_key UNIQUE (blocker_id, blocked_id),
  CONSTRAINT member_blocks_not_self CHECK (blocker_id <> blocked_id)
);
CREATE INDEX member_blocks_blocked_id_idx ON public.member_blocks (blocked_id);

GRANT SELECT, INSERT, DELETE ON public.member_blocks TO authenticated;
GRANT ALL ON public.member_blocks TO service_role;

ALTER TABLE public.member_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see their own blocks" ON public.member_blocks
  FOR SELECT TO authenticated USING (blocker_id = auth.uid());
CREATE POLICY "Members add their own blocks" ON public.member_blocks
  FOR INSERT TO authenticated WITH CHECK (blocker_id = auth.uid());
CREATE POLICY "Members remove their own blocks" ON public.member_blocks
  FOR DELETE TO authenticated USING (blocker_id = auth.uid());