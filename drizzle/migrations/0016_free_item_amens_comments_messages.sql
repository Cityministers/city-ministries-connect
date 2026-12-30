ALTER TABLE public.conversations ADD COLUMN free_item_id uuid REFERENCES public.church_free_items(id) ON DELETE SET NULL;
CREATE INDEX conversations_free_item_id_idx ON public.conversations (free_item_id) WHERE free_item_id IS NOT NULL;

CREATE TABLE public.free_item_amens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.church_free_items(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, giver_id)
);
CREATE INDEX free_item_amens_giver_idx ON public.free_item_amens (giver_id);
GRANT SELECT, DELETE ON public.free_item_amens TO authenticated;
GRANT ALL ON public.free_item_amens TO service_role;
ALTER TABLE public.free_item_amens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members see their own free item amens" ON public.free_item_amens
  FOR SELECT TO authenticated USING (giver_id = (SELECT auth.uid()));
CREATE POLICY "Members take back their own free item amens" ON public.free_item_amens
  FOR DELETE TO authenticated USING (giver_id = (SELECT auth.uid()));

CREATE TABLE public.free_item_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.church_free_items(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) >= 1 AND char_length(body) <= 600),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX free_item_comments_item_idx ON public.free_item_comments (item_id, created_at DESC);
CREATE INDEX free_item_comments_author_idx ON public.free_item_comments (author_id);
GRANT SELECT ON public.free_item_comments TO anon;
GRANT SELECT, DELETE ON public.free_item_comments TO authenticated;
GRANT ALL ON public.free_item_comments TO service_role;
ALTER TABLE public.free_item_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visible comments on free items the caller can see" ON public.free_item_comments
  FOR SELECT TO anon, authenticated
  USING (status = 'active' AND item_id IN (SELECT i.id FROM public.church_free_items i WHERE i.status = 'active'));
CREATE POLICY "Members delete their own free item comments" ON public.free_item_comments
  FOR DELETE TO authenticated USING (author_id = (SELECT auth.uid()));

CREATE FUNCTION public.free_item_counts(ids uuid[])
RETURNS TABLE(item_id uuid, amens integer, comments integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT i.id,
    (SELECT count(*)::int FROM public.free_item_amens a WHERE a.item_id = i.id),
    (SELECT count(*)::int FROM public.free_item_comments c WHERE c.item_id = i.id AND c.status = 'active')
  FROM public.church_free_items i WHERE i.id = ANY(ids);
$$;
REVOKE ALL ON FUNCTION public.free_item_counts(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.free_item_counts(uuid[]) TO service_role;