ALTER TABLE public.church_free_items DROP CONSTRAINT church_free_items_status_check;
ALTER TABLE public.church_free_items
  ADD CONSTRAINT church_free_items_status_check
  CHECK (status = ANY (ARRAY['active'::text, 'taken'::text, 'hidden'::text, 'pending'::text]));

DROP POLICY "Members offer free items, through a church only as its insider" ON public.church_free_items;
CREATE POLICY "Members offer free items; a church board item waits for the church"
  ON public.church_free_items FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND (
      (church_id IS NULL AND status = 'active')
      OR (church_id IS NOT NULL AND status = 'pending' AND public.can_see_church_free(church_id))
      OR (
        church_id IS NOT NULL AND status = 'active'
        AND EXISTS (
          SELECT 1 FROM public.churches c
          WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid())
        )
      )
    )
  );

CREATE POLICY "Churches approve items waiting for their Free board"
  ON public.church_free_items FOR UPDATE TO authenticated
  USING (
    status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.churches c
      WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    status = 'active'
    AND EXISTS (
      SELECT 1 FROM public.churches c
      WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid())
    )
  );