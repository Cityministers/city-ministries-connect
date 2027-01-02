ALTER TABLE public.church_free_items ADD COLUMN anonymous boolean NOT NULL DEFAULT false;

ALTER TABLE public.profiles ADD COLUMN home_church_id uuid REFERENCES public.churches(id) ON DELETE SET NULL;
CREATE INDEX profiles_home_church_id_idx ON public.profiles (home_church_id);

CREATE TABLE public.agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL UNIQUE REFERENCES public.conversations(id) ON DELETE CASCADE,
  free_item_id uuid UNIQUE REFERENCES public.church_free_items(id) ON DELETE CASCADE,
  ministry_id uuid REFERENCES public.user_ministries(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agreements_two_people CHECK (poster_id <> receiver_id),
  CONSTRAINT agreements_one_subject CHECK ((free_item_id IS NULL) <> (ministry_id IS NULL))
);
CREATE INDEX agreements_poster_id_idx ON public.agreements (poster_id);
CREATE INDEX agreements_receiver_id_idx ON public.agreements (receiver_id);
CREATE INDEX agreements_ministry_id_idx ON public.agreements (ministry_id);
GRANT SELECT ON public.agreements TO authenticated;
GRANT ALL ON public.agreements TO service_role;
ALTER TABLE public.agreements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "The two people in an agreement read it" ON public.agreements
  FOR SELECT TO authenticated
  USING (poster_id = (select auth.uid()) OR receiver_id = (select auth.uid()));

CREATE TABLE public.agreement_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL UNIQUE REFERENCES public.agreements(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hearts smallint NOT NULL CHECK (hearts BETWEEN 1 AND 5),
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agreement_reviews_two_people CHECK (reviewer_id <> reviewee_id)
);
CREATE INDEX agreement_reviews_reviewee_idx ON public.agreement_reviews (reviewee_id, created_at DESC);
CREATE INDEX agreement_reviews_reviewer_idx ON public.agreement_reviews (reviewer_id);
GRANT SELECT, DELETE ON public.agreement_reviews TO authenticated;
GRANT ALL ON public.agreement_reviews TO service_role;
ALTER TABLE public.agreement_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read visible reviews and their own" ON public.agreement_reviews
  FOR SELECT TO authenticated
  USING (status = 'active' OR reviewer_id = (select auth.uid()));
CREATE POLICY "Writers delete their own review" ON public.agreement_reviews
  FOR DELETE TO authenticated
  USING (reviewer_id = (select auth.uid()));

CREATE FUNCTION public.heart_summary(ids uuid[])
RETURNS TABLE(member_id uuid, hearts numeric, reviews integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT reviewee_id, round(avg(hearts)::numeric, 1), count(*)::integer
  FROM public.agreement_reviews
  WHERE reviewee_id = ANY(ids) AND status = 'active'
  GROUP BY reviewee_id
$$;
REVOKE EXECUTE ON FUNCTION public.heart_summary(uuid[]) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.heart_summary(uuid[]) TO service_role;