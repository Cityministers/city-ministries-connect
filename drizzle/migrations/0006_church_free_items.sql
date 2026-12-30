ALTER TABLE public.churches ADD COLUMN free_public boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.is_church_insider(_church_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.churches c
    WHERE c.id = _church_id
      AND (
        c.owner_id = (SELECT auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.church_members m
          WHERE m.church_id = c.id AND m.user_id = (SELECT auth.uid()) AND m.status = 'approved'
        )
      )
  );
$$;
REVOKE ALL ON FUNCTION public.is_church_insider(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_church_insider(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_see_church_free(_church_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.churches c WHERE c.id = _church_id AND c.free_public)
      OR public.is_church_insider(_church_id);
$$;
REVOKE ALL ON FUNCTION public.can_see_church_free(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_see_church_free(uuid) TO anon, authenticated, service_role;

CREATE TABLE public.church_free_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  church_id uuid NOT NULL REFERENCES public.churches(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 400),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'taken', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX church_free_items_church_idx ON public.church_free_items (church_id, status, created_at DESC);
CREATE INDEX church_free_items_owner_idx ON public.church_free_items (owner_id);

GRANT SELECT ON public.church_free_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.church_free_items TO authenticated;
GRANT ALL ON public.church_free_items TO service_role;

ALTER TABLE public.church_free_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Free items follow the church's Free section setting"
  ON public.church_free_items FOR SELECT TO anon, authenticated
  USING (
    (status = 'active' AND public.can_see_church_free(church_id))
    OR owner_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.churches c WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid()))
  );

CREATE POLICY "Church owners and accepted members offer free items"
  ON public.church_free_items FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()) AND status = 'active' AND public.is_church_insider(church_id));

CREATE POLICY "Givers and church owners change free items"
  ON public.church_free_items FOR UPDATE TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.churches c WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.churches c WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid()))
  );

CREATE POLICY "Givers and church owners remove free items"
  ON public.church_free_items FOR DELETE TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.churches c WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid()))
  );