CREATE OR REPLACE FUNCTION public.is_church_staff(_church_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.churches c
    WHERE c.id = _church_id AND c.owner_id = (SELECT auth.uid())
  ) OR EXISTS (
    SELECT 1 FROM public.church_members m
    WHERE m.church_id = _church_id
      AND m.user_id = (SELECT auth.uid())
      AND m.role = 'moderator'
      AND m.status = 'approved'
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_church_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_church_staff(uuid) TO authenticated, service_role;

CREATE POLICY "Church moderators read their board's posts"
ON public.church_posts FOR SELECT TO authenticated
USING (public.is_church_staff(church_id));

CREATE POLICY "Church moderators decide board requests"
ON public.church_posts FOR UPDATE TO authenticated
USING (public.is_church_staff(church_id))
WITH CHECK (public.is_church_staff(church_id));

CREATE POLICY "Church moderators read their church's members"
ON public.church_members FOR SELECT TO authenticated
USING (public.is_church_staff(church_id));

CREATE POLICY "Church moderators read items waiting for their Free board"
ON public.church_free_items FOR SELECT TO authenticated
USING (church_id IS NOT NULL AND public.is_church_staff(church_id));

DROP POLICY "People can ask to attend a church" ON public.church_members;
CREATE POLICY "People can ask to attend a church"
ON public.church_members FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND added_by IS NULL AND status = 'pending' AND role = 'member');

CREATE INDEX IF NOT EXISTS church_members_church_status_idx ON public.church_members (church_id, status);
CREATE INDEX IF NOT EXISTS church_posts_church_status_idx ON public.church_posts (church_id, status);
CREATE INDEX IF NOT EXISTS prayers_church_status_idx ON public.prayers (church_id, status) WHERE church_id IS NOT NULL;