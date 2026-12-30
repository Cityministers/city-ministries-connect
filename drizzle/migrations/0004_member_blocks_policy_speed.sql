ALTER POLICY "Members see their own blocks" ON public.member_blocks USING (blocker_id = (select auth.uid()));
ALTER POLICY "Members add their own blocks" ON public.member_blocks WITH CHECK (blocker_id = (select auth.uid()));
ALTER POLICY "Members remove their own blocks" ON public.member_blocks USING (blocker_id = (select auth.uid()));