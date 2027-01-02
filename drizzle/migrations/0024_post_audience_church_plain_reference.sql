ALTER TABLE public.user_ministries DROP CONSTRAINT IF EXISTS user_ministries_audience_church_id_fkey;
ALTER TABLE public.user_needs DROP CONSTRAINT IF EXISTS user_needs_audience_church_id_fkey;
ALTER TABLE public.prayers DROP CONSTRAINT IF EXISTS prayers_audience_church_id_fkey;
ALTER TABLE public.community_events DROP CONSTRAINT IF EXISTS community_events_audience_church_id_fkey;
ALTER TABLE public.church_free_items DROP CONSTRAINT IF EXISTS church_free_items_audience_church_id_fkey;
NOTIFY pgrst, 'reload schema';