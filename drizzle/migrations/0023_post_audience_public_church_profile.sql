ALTER TABLE public.user_ministries
  ADD COLUMN audience text NOT NULL DEFAULT 'public' CHECK (audience IN ('public','church','profile')),
  ADD COLUMN audience_church_id uuid REFERENCES public.churches(id) ON DELETE SET NULL;
ALTER TABLE public.user_needs
  ADD COLUMN audience text NOT NULL DEFAULT 'public' CHECK (audience IN ('public','church','profile')),
  ADD COLUMN audience_church_id uuid REFERENCES public.churches(id) ON DELETE SET NULL;
ALTER TABLE public.prayers
  ADD COLUMN audience text NOT NULL DEFAULT 'public' CHECK (audience IN ('public','church','profile')),
  ADD COLUMN audience_church_id uuid REFERENCES public.churches(id) ON DELETE SET NULL;
ALTER TABLE public.community_events
  ADD COLUMN audience text NOT NULL DEFAULT 'public' CHECK (audience IN ('public','church','profile')),
  ADD COLUMN audience_church_id uuid REFERENCES public.churches(id) ON DELETE SET NULL;
ALTER TABLE public.church_free_items
  ADD COLUMN audience text NOT NULL DEFAULT 'public' CHECK (audience IN ('public','church','profile')),
  ADD COLUMN audience_church_id uuid REFERENCES public.churches(id) ON DELETE SET NULL;

CREATE INDEX user_ministries_audience_church_idx ON public.user_ministries (audience_church_id) WHERE audience_church_id IS NOT NULL;
CREATE INDEX user_needs_audience_church_idx ON public.user_needs (audience_church_id) WHERE audience_church_id IS NOT NULL;
CREATE INDEX prayers_audience_church_idx ON public.prayers (audience_church_id) WHERE audience_church_id IS NOT NULL;
CREATE INDEX community_events_audience_church_idx ON public.community_events (audience_church_id) WHERE audience_church_id IS NOT NULL;
CREATE INDEX church_free_items_audience_church_idx ON public.church_free_items (audience_church_id) WHERE audience_church_id IS NOT NULL;
CREATE INDEX user_ministries_profile_only_idx ON public.user_ministries (owner_id) WHERE audience = 'profile';
CREATE INDEX user_needs_profile_only_idx ON public.user_needs (owner_id) WHERE audience = 'profile';
CREATE INDEX prayers_profile_only_idx ON public.prayers (owner_id) WHERE audience = 'profile';
CREATE INDEX church_free_items_profile_only_idx ON public.church_free_items (owner_id) WHERE audience = 'profile';

-- Who a church-only post is for: the church, its accepted members, and members who chose it as their Home Church.
CREATE OR REPLACE FUNCTION public.in_church_audience(_church_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT (SELECT auth.uid()) IS NOT NULL
    AND _church_id IS NOT NULL
    AND (
      public.is_church_insider(_church_id)
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = (SELECT auth.uid()) AND p.home_church_id = _church_id
      )
    );
$$;
REVOKE EXECUTE ON FUNCTION public.in_church_audience(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.in_church_audience(uuid) TO authenticated, service_role;

-- Restrictive: these narrow every existing read rule, and change nothing for public posts.
CREATE POLICY "Visitors read public ministries only" ON public.user_ministries AS RESTRICTIVE FOR SELECT TO anon USING (audience = 'public');
CREATE POLICY "Members read ministries meant for them" ON public.user_ministries AS RESTRICTIVE FOR SELECT TO authenticated
  USING (audience = 'public' OR owner_id = (SELECT auth.uid()) OR (audience = 'church' AND public.in_church_audience(audience_church_id)) OR (SELECT private.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Visitors read public needs only" ON public.user_needs AS RESTRICTIVE FOR SELECT TO anon USING (audience = 'public');
CREATE POLICY "Members read needs meant for them" ON public.user_needs AS RESTRICTIVE FOR SELECT TO authenticated
  USING (audience = 'public' OR owner_id = (SELECT auth.uid()) OR (audience = 'church' AND public.in_church_audience(audience_church_id)) OR (SELECT private.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Visitors read public prayers only" ON public.prayers AS RESTRICTIVE FOR SELECT TO anon USING (audience = 'public');
CREATE POLICY "Members read prayers meant for them" ON public.prayers AS RESTRICTIVE FOR SELECT TO authenticated
  USING (audience = 'public' OR owner_id = (SELECT auth.uid()) OR (audience = 'church' AND public.in_church_audience(audience_church_id)) OR (SELECT private.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Visitors read public events only" ON public.community_events AS RESTRICTIVE FOR SELECT TO anon USING (audience = 'public');
CREATE POLICY "Members read events meant for them" ON public.community_events AS RESTRICTIVE FOR SELECT TO authenticated
  USING (audience = 'public' OR owner_id = (SELECT auth.uid()) OR (audience = 'church' AND public.in_church_audience(audience_church_id)) OR (SELECT private.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Visitors read public free items only" ON public.church_free_items AS RESTRICTIVE FOR SELECT TO anon USING (audience = 'public');
CREATE POLICY "Members read free items meant for them" ON public.church_free_items AS RESTRICTIVE FOR SELECT TO authenticated
  USING (audience = 'public' OR owner_id = (SELECT auth.uid()) OR (audience = 'church' AND public.in_church_audience(audience_church_id)) OR (SELECT private.has_role((SELECT auth.uid()), 'admin'::public.app_role)));