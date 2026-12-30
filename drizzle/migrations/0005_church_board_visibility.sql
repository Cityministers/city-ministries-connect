ALTER TABLE public.churches ADD COLUMN board_public boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.can_see_church_board(_church_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.churches c
    WHERE c.id = _church_id
      AND (
        c.board_public
        OR c.owner_id = (SELECT auth.uid())
        OR EXISTS (
          SELECT 1
          FROM public.church_members m
          WHERE m.church_id = c.id
            AND m.user_id = (SELECT auth.uid())
            AND m.status = 'approved'
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.can_see_church_board(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_see_church_board(uuid) TO anon, authenticated, service_role;

DROP POLICY "Anyone can view approved church posts" ON public.church_posts;
CREATE POLICY "Approved church posts follow the board setting"
  ON public.church_posts
  FOR SELECT
  TO public
  USING (
    (status = 'approved' AND public.can_see_church_board(church_id))
    OR requested_by = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.churches c
      WHERE c.id = church_posts.church_id AND c.owner_id = (SELECT auth.uid())
    )
  );