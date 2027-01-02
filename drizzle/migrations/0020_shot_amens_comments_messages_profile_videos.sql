ALTER TABLE public.neighborhood_videos ADD COLUMN on_home boolean NOT NULL DEFAULT true;

ALTER TABLE public.conversations ADD COLUMN shot_id uuid REFERENCES public.neighborhood_videos(id) ON DELETE SET NULL;
CREATE INDEX conversations_shot_id_idx ON public.conversations (shot_id) WHERE shot_id IS NOT NULL;

CREATE TABLE public.shot_amens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.neighborhood_videos(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (video_id, giver_id)
);
CREATE INDEX shot_amens_giver_idx ON public.shot_amens (giver_id);
GRANT SELECT, DELETE ON public.shot_amens TO authenticated;
GRANT ALL ON public.shot_amens TO service_role;
ALTER TABLE public.shot_amens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members see their own shot amens" ON public.shot_amens
  FOR SELECT TO authenticated USING (giver_id = (SELECT auth.uid()));
CREATE POLICY "Members take back their own shot amens" ON public.shot_amens
  FOR DELETE TO authenticated USING (giver_id = (SELECT auth.uid()));

CREATE TABLE public.shot_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.neighborhood_videos(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) >= 1 AND char_length(body) <= 600),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shot_comments_video_idx ON public.shot_comments (video_id, created_at DESC);
CREATE INDEX shot_comments_author_idx ON public.shot_comments (author_id);
GRANT SELECT ON public.shot_comments TO anon;
GRANT SELECT, DELETE ON public.shot_comments TO authenticated;
GRANT ALL ON public.shot_comments TO service_role;
ALTER TABLE public.shot_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visible comments on approved shots" ON public.shot_comments
  FOR SELECT TO anon, authenticated
  USING (status = 'active' AND video_id IN (SELECT v.id FROM public.neighborhood_videos v WHERE v.status = 'approved'));
CREATE POLICY "Members delete their own shot comments" ON public.shot_comments
  FOR DELETE TO authenticated USING (author_id = (SELECT auth.uid()));

CREATE FUNCTION public.shot_counts(ids uuid[])
RETURNS TABLE(video_id uuid, amens integer, comments integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT v.id,
    (SELECT count(*)::int FROM public.shot_amens a WHERE a.video_id = v.id),
    (SELECT count(*)::int FROM public.shot_comments c WHERE c.video_id = v.id AND c.status = 'active')
  FROM public.neighborhood_videos v WHERE v.id = ANY(ids);
$$;
REVOKE ALL ON FUNCTION public.shot_counts(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.shot_counts(uuid[]) TO service_role;