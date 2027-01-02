import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { mediaPaths } from "@/lib/api-schemas/app-church";
import {
  ChurchMediaItem,
  ChurchMediaRef,
  churchMediaRoom,
  FinishedChurchVideo,
  NewChurchPhoto,
  NewChurchVideo,
  withoutChurchMedia,
} from "@/lib/api-schemas/app-church-edit";
import { VIDEO_TYPES, VideoUpload } from "@/lib/api-schemas/app-events";
import { apiDelete, apiError, apiHandlers, apiPatch, apiPost, apiPut } from "@/lib/api-route";

const NOT_YOURS = "Only the church itself can change its photos and videos.";
const FULL = "This church's page already has as many photos and videos as it can hold.";

export const Route = createFileRoute("/api/public/app-church-media")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addChurchPhoto",
        input: NewChurchPhoto,
        output: ChurchMediaItem,
        handler: async ({ input, supabase, userId }) => {
          const { ownedChurch, removeChurchFile, signChurchMedia, storeChurchPhoto } =
            await import("@/lib/church-profile.server");
          const church = await ownedChurch(supabase, userId, input.id);
          if (!church) throw apiError(403, NOT_YOURS);
          const shown = mediaPaths(church.avatar_url, church.gallery);
          if (!churchMediaRoom(shown, "image")) throw apiError(400, FULL);
          const path = await storeChurchPhoto(userId, input.photo);
          if (!path) throw apiError(400, "That photo couldn't be read. Try another one.");
          // Written as the church: the access rules let only its owner change the row.
          const { data, error } = await supabase
            .from("churches")
            .update({ gallery: [...shown, { path, kind: "image" }] })
            .eq("id", church.id)
            .eq("owner_id", userId)
            .select("id");
          if (error || data.length === 0) {
            await removeChurchFile(userId, path);
            throw error ?? apiError(403, NOT_YOURS);
          }
          const url = (await signChurchMedia([path])).get(path) ?? "";
          return { id: path, url, video: false };
        },
      }),
      // A video is too large to pass through this server, so the phone sends it straight to storage.
      apiPut({
        name: "startChurchVideo",
        input: NewChurchVideo,
        output: VideoUpload,
        handler: async ({ input, supabase, userId }) => {
          const { churchVideoUpload, ownedChurch } = await import("@/lib/church-profile.server");
          const church = await ownedChurch(supabase, userId, input.id);
          if (!church) throw apiError(403, NOT_YOURS);
          if (!churchMediaRoom(mediaPaths(church.avatar_url, church.gallery), "video"))
            throw apiError(400, FULL);
          return churchVideoUpload(userId, VIDEO_TYPES[input.type]);
        },
      }),
      apiPatch({
        name: "finishChurchVideo",
        input: FinishedChurchVideo,
        output: ChurchMediaItem,
        handler: async ({ input, supabase, userId }) => {
          const { churchVideoArrived, ownedChurch, removeChurchFile, signChurchMedia } =
            await import("@/lib/church-profile.server");
          const church = await ownedChurch(supabase, userId, input.id);
          if (!church) throw apiError(403, NOT_YOURS);
          const shown = mediaPaths(church.avatar_url, church.gallery);
          const path = `${userId}/${input.uploadId}`;
          if (shown.some((m) => m.path === path)) throw apiError(409, "Already added.");
          if (!churchMediaRoom(shown, "video")) {
            await removeChurchFile(userId, path);
            throw apiError(400, FULL);
          }
          // Only a file that really arrived in the church's own folder is listed.
          if (!(await churchVideoArrived(userId, input.uploadId))) {
            await removeChurchFile(userId, path);
            throw apiError(400, "The video didn't finish uploading or is too large.");
          }
          {
            const { framesOf, scanPictures, SCAN_VIDEO_REFUSED } = await import("@/lib/media-scan.server");
            const stills = framesOf(input.frames);
            const verdict = stills.length > 0 ? await scanPictures(stills) : "unsure";
            if (verdict !== "ok") {
              await removeChurchFile(userId, path);
              throw apiError(
                verdict === "refuse" ? 400 : 503,
                verdict === "refuse" ? SCAN_VIDEO_REFUSED : "We couldn't check this video right now. Try again in a minute.",
              );
            }
          }
          const { data, error } = await supabase
            .from("churches")
            .update({ gallery: [...shown, { path, kind: "video" }] })
            .eq("id", church.id)
            .eq("owner_id", userId)
            .select("id");
          if (error || data.length === 0) {
            await removeChurchFile(userId, path);
            throw error ?? apiError(403, NOT_YOURS);
          }
          const url = (await signChurchMedia([path])).get(path) ?? "";
          return { id: path, url, video: true };
        },
      }),
      apiDelete({
        name: "removeChurchMedia",
        input: ChurchMediaRef,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { ownedChurch, removeChurchFile } = await import("@/lib/church-profile.server");
          const church = await ownedChurch(supabase, userId, input.id);
          if (!church) throw apiError(403, NOT_YOURS);
          const shown = mediaPaths(church.avatar_url, church.gallery);
          // Only something this church's page really holds can be named.
          if (!shown.some((m) => m.path === input.mediaId)) return { ok: true };
          const next = withoutChurchMedia(shown, church.avatar_url, input.mediaId);
          const { data, error } = await supabase
            .from("churches")
            .update({ gallery: next.gallery, avatar_url: next.avatar })
            .eq("id", church.id)
            .eq("owner_id", userId)
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(403, NOT_YOURS);
          await removeChurchFile(userId, input.mediaId);
          return { ok: true };
        },
      }),
    ),
  },
});
