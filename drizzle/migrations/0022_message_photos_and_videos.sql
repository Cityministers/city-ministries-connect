ALTER TABLE public.messages
  ADD COLUMN media_kind text,
  ADD COLUMN media_path text;

ALTER TABLE public.messages
  ADD CONSTRAINT messages_media_kind_check
    CHECK (media_kind IS NULL OR media_kind IN ('photo', 'video')),
  ADD CONSTRAINT messages_media_together_check
    CHECK ((media_kind IS NULL) = (media_path IS NULL)),
  ADD CONSTRAINT messages_media_own_folder_check
    CHECK (
      media_path IS NULL
      OR (media_path LIKE conversation_id::text || '/%' AND media_path NOT LIKE '%..%')
    );