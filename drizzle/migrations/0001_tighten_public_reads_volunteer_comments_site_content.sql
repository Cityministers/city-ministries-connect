-- Volunteer list: own entry only; the public page reads a safe projection on the server.
DROP POLICY IF EXISTS "Volunteer list is public" ON public.volunteer_signups;
CREATE POLICY "Members read their own volunteer entry" ON public.volunteer_signups
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
REVOKE SELECT ON public.volunteer_signups FROM anon;

-- Volunteer RSVPs: own RSVPs only.
DROP POLICY IF EXISTS "RSVPs public" ON public.volunteer_rsvps;
CREATE POLICY "Members read their own RSVPs" ON public.volunteer_rsvps
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
REVOKE SELECT ON public.volunteer_rsvps FROM anon;

-- Post comments: own comments only; lists and counts are served by the app's server.
DROP POLICY IF EXISTS "Comments are viewable by everyone" ON public.post_comments;
CREATE POLICY "Members read their own comments" ON public.post_comments
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
REVOKE SELECT ON public.post_comments FROM anon;

-- Page wording: only the wording columns, and only entries that have text; admins read everything.
DROP POLICY IF EXISTS "Anyone can read site content" ON public.site_content;
CREATE POLICY "Visitors read published wording" ON public.site_content
  FOR SELECT TO anon
  USING (btrim(value) <> '');
CREATE POLICY "Members read published wording, admins read all" ON public.site_content
  FOR SELECT TO authenticated
  USING (
    btrim(value) <> ''
    OR EXISTS (
      SELECT 1 FROM public.user_roles r
      WHERE r.user_id = (select auth.uid()) AND r.role = 'admin'::public.app_role
    )
  );
REVOKE SELECT ON public.site_content FROM anon, authenticated;
GRANT SELECT (key, value) ON public.site_content TO anon;
GRANT SELECT (key, value, updated_at) ON public.site_content TO authenticated;