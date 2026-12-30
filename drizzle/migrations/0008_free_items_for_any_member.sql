ALTER TABLE public.church_free_items ALTER COLUMN church_id DROP NOT NULL;

ALTER TABLE public.church_free_items
  ADD COLUMN photo_path text,
  ADD COLUMN city text NOT NULL DEFAULT '',
  ADD COLUMN zip text NOT NULL DEFAULT '';

ALTER TABLE public.church_free_items
  ADD CONSTRAINT church_free_items_photo_path_check CHECK (photo_path IS NULL OR char_length(photo_path) <= 200),
  ADD CONSTRAINT church_free_items_city_check CHECK (char_length(city) <= 80),
  ADD CONSTRAINT church_free_items_zip_check CHECK (char_length(zip) <= 20);

CREATE INDEX church_free_items_recent_idx ON public.church_free_items (status, created_at DESC, id);

DROP POLICY "Church owners and accepted members offer free items" ON public.church_free_items;
CREATE POLICY "Members offer free items, through a church only as its insider"
  ON public.church_free_items FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND status = 'active'
    AND (church_id IS NULL OR public.is_church_insider(church_id))
  );

DROP POLICY "Free items follow the church's Free section setting" ON public.church_free_items;
CREATE POLICY "Free items are public unless their church keeps its Free section for members"
  ON public.church_free_items FOR SELECT TO anon, authenticated
  USING (
    (status = 'active' AND (church_id IS NULL OR public.can_see_church_free(church_id)))
    OR owner_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.churches c
      WHERE c.id = church_free_items.church_id AND c.owner_id = (SELECT auth.uid())
    )
  );