ALTER TABLE public.conversations ADD COLUMN event_id uuid REFERENCES public.community_events(id) ON DELETE SET NULL;
CREATE INDEX conversations_event_id_idx ON public.conversations(event_id) WHERE event_id IS NOT NULL;

CREATE TABLE public.community_event_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('photo','video')),
  path text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_event_media_event_idx ON public.community_event_media(event_id, created_at);
ALTER TABLE public.community_event_media ENABLE ROW LEVEL SECURITY;
-- The events a caller may read are decided by community_events' own rules.
CREATE POLICY "Media of events the caller can see" ON public.community_event_media
  FOR SELECT TO anon, authenticated
  USING (event_id IN (SELECT id FROM public.community_events));
GRANT SELECT ON public.community_event_media TO anon, authenticated;
GRANT ALL ON public.community_event_media TO service_role;

CREATE TABLE public.event_amens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, giver_id)
);
ALTER TABLE public.event_amens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members see their own event amens" ON public.event_amens
  FOR SELECT TO authenticated USING (giver_id = (SELECT auth.uid()));
CREATE POLICY "Members take back their own event amens" ON public.event_amens
  FOR DELETE TO authenticated USING (giver_id = (SELECT auth.uid()));
GRANT SELECT, DELETE ON public.event_amens TO authenticated;
GRANT ALL ON public.event_amens TO service_role;

CREATE TABLE public.event_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.community_events(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 600),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX event_comments_event_idx ON public.event_comments(event_id, created_at DESC);
ALTER TABLE public.event_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visible comments on events the caller can see" ON public.event_comments
  FOR SELECT TO anon, authenticated
  USING (status = 'active' AND event_id IN (SELECT id FROM public.community_events));
CREATE POLICY "Members delete their own event comments" ON public.event_comments
  FOR DELETE TO authenticated USING (author_id = (SELECT auth.uid()));
GRANT SELECT ON public.event_comments TO anon;
GRANT SELECT, DELETE ON public.event_comments TO authenticated;
GRANT ALL ON public.event_comments TO service_role;

-- Totals span every member's Amen, which no single member may read row by row: server only.
CREATE FUNCTION public.event_counts(ids uuid[])
RETURNS TABLE (event_id uuid, amens integer, comments integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id,
    (SELECT count(*)::int FROM public.event_amens a WHERE a.event_id = e.id),
    (SELECT count(*)::int FROM public.event_comments c WHERE c.event_id = e.id AND c.status = 'active')
  FROM public.community_events e WHERE e.id = ANY(ids);
$$;
REVOKE ALL ON FUNCTION public.event_counts(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_counts(uuid[]) TO service_role;