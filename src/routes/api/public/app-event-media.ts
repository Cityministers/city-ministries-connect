import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  EventMedia,
  FinishedEventVideo,
  mediaRoom,
  NewEventPhoto,
  NewEventVideo,
  ownMedia,
  VIDEO_TYPES,
  VideoUpload,
} from "@/lib/api-schemas/app-events";
import { apiDelete, apiError, apiHandlers, apiPatch, apiPost, apiPut } from "@/lib/api-route";

const NOT_HOST = "Only the approved hosting church can change this event's photos and videos.";
const FULL = "This event already has as many photos and videos as it can hold.";

export const Route = createFileRoute("/api/public/app-event-media")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addEventPhoto",
        input: NewEventPhoto,
        output: EventMedia,
        handler: async ({ input, supabase, userId }) => {
          const { addEventMedia, hostedEvent, storeEventPhoto } =
            await import("@/lib/events.server");
          const event = await hostedEvent(supabase, userId, input.id);
          if (!event) throw apiError(403, NOT_HOST);
          if (!mediaRoom(event.media, "photo")) throw apiError(400, FULL);
          const path = await storeEventPhoto(event.id, input.photo);
          if (!path) throw apiError(400, "That photo couldn't be read. Try another one.");
          return addEventMedia(event.id, "photo", path);
        },
      }),
      // A video is too large to pass through this server, so the phone sends it straight to storage.
      apiPut({
        name: "startEventVideo",
        input: NewEventVideo,
        output: VideoUpload,
        handler: async ({ input, supabase, userId }) => {
          const { EVENT_BUCKET, hostedEvent } = await import("@/lib/events.server");
          const event = await hostedEvent(supabase, userId, input.id);
          if (!event) throw apiError(403, NOT_HOST);
          if (!mediaRoom(event.media, "video")) throw apiError(400, FULL);
          const uploadId = `${crypto.randomUUID()}.${VIDEO_TYPES[input.type]}`;
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin.storage
            .from(EVENT_BUCKET)
            .createSignedUploadUrl(`${event.id}/${uploadId}`);
          if (error) throw new Error(error.message);
          return { uploadUrl: data.signedUrl, uploadId };
        },
      }),
      apiPatch({
        name: "finishEventVideo",
        input: FinishedEventVideo,
        output: EventMedia,
        handler: async ({ input, supabase, userId }) => {
          const { addEventMedia, EVENT_BUCKET, hostedEvent } = await import("@/lib/events.server");
          const event = await hostedEvent(supabase, userId, input.id);
          if (!event) throw apiError(403, NOT_HOST);
          if (!mediaRoom(event.media, "video")) throw apiError(400, FULL);
          const path = `${event.id}/${input.uploadId}`;
          if (event.media.some((m) => m.path === path)) throw apiError(409, "Already added.");
          // Only a file that really arrived in this event's folder is listed.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: files } = await supabaseAdmin.storage
            .from(EVENT_BUCKET)
            .list(event.id, { search: input.uploadId, limit: 5 });
          if (!files?.some((f) => f.name === input.uploadId))
            throw apiError(400, "The video didn't finish uploading. Try again.");
          {
            const { framesOf, scanPictures, SCAN_VIDEO_REFUSED } = await import("@/lib/media-scan.server");
            const stills = framesOf(input.frames);
            const verdict = stills.length > 0 ? await scanPictures(stills) : "unsure";
            if (verdict !== "ok") {
              await supabaseAdmin.storage.from(EVENT_BUCKET).remove([path]);
              throw apiError(
                verdict === "refuse" ? 400 : 503,
                verdict === "refuse" ? SCAN_VIDEO_REFUSED : "We couldn't check this video right now. Try again in a minute.",
              );
            }
          }
          return addEventMedia(event.id, "video", path);
        },
      }),
      apiDelete({
        name: "removeEventMedia",
        input: z.object({ id: z.uuid(), mediaId: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { EVENT_BUCKET, hostedEvent } = await import("@/lib/events.server");
          const event = await hostedEvent(supabase, userId, input.id);
          if (!event) throw apiError(403, NOT_HOST);
          const item = event.media.find((m) => m.id === input.mediaId);
          if (!item) return { ok: true };
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin
            .from("community_event_media")
            .delete()
            .eq("id", item.id)
            .eq("event_id", event.id);
          if (error) throw error;
          if (ownMedia(item.path, event.id))
            await supabaseAdmin.storage.from(EVENT_BUCKET).remove([item.path]);
          return { ok: true };
        },
      }),
    ),
  },
});
