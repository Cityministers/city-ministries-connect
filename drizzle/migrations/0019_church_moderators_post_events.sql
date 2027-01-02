DROP POLICY events_insert_owner ON public.community_events;
CREATE POLICY events_insert_host ON public.community_events FOR INSERT TO authenticated
WITH CHECK (
  owner_id = (SELECT auth.uid())
  AND public.is_church_staff(church_id)
  AND church_id IN (SELECT c.id FROM public.churches c WHERE c.status = 'active' AND c.events_approved)
);

DROP POLICY events_update_owner ON public.community_events;
CREATE POLICY events_update_host ON public.community_events FOR UPDATE TO authenticated
USING (
  public.is_church_staff(church_id)
  AND church_id IN (SELECT c.id FROM public.churches c WHERE c.status = 'active' AND c.events_approved)
)
WITH CHECK (
  public.is_church_staff(church_id)
  AND church_id IN (SELECT c.id FROM public.churches c WHERE c.status = 'active' AND c.events_approved)
);

CREATE POLICY events_read_host ON public.community_events FOR SELECT TO authenticated
USING (public.is_church_staff(church_id));

CREATE OR REPLACE FUNCTION public.guard_event_host()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.church_id IS DISTINCT FROM OLD.church_id THEN
    RAISE EXCEPTION 'An event keeps its church and its poster';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_event_host() FROM public, anon, authenticated;

CREATE TRIGGER community_events_keep_host
BEFORE UPDATE ON public.community_events
FOR EACH ROW EXECUTE FUNCTION public.guard_event_host();