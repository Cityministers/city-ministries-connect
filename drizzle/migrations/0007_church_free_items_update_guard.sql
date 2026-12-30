REVOKE UPDATE ON public.church_free_items FROM authenticated;
GRANT UPDATE (status, updated_at) ON public.church_free_items TO authenticated;

DROP POLICY "Givers and church owners change free items" ON public.church_free_items;
CREATE POLICY "Givers and church owners mark free items as taken"
  ON public.church_free_items FOR UPDATE TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.churches c WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    status = 'taken'
    AND (
      owner_id = (SELECT auth.uid())
      OR EXISTS (SELECT 1 FROM public.churches c WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid()))
    )
  );