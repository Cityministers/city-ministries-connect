import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { VIDEO_TYPES, VideoUpload } from "@/lib/api-schemas/app-events";
import { afterClause, areaZip, nextPage, searchClause, searchTerm } from "@/lib/api-schemas/app-search";
import {
  NewShot,
  NewShotUpload,
  Shot,
  SHOT_LIMITS,
  shotHasPlace,
  ShotList,
  ShotsInput,
  showsOnHome,
} from "@/lib/api-schemas/app-shots";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost, apiPut } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-shots")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listShots",
        public: true,
        input: ShotsInput,
        output: ShotList,
        handler: async ({ input, supabase, userId, request }) => {
          const { SHOT_COLUMNS, showShots } = await import("@/lib/shots.server");
          // A signed-in member never sees someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));

          // One shot, opened from a link or the row: approved, or the caller's own.
          if (input.id) {
            let lookup = supabase.from("neighborhood_videos").select(SHOT_COLUMNS).eq("id", input.id);
            lookup = userId
              ? lookup.or(`status.eq.approved,owner_id.eq.${userId}`)
              : lookup.eq("status", "approved");
            if (hidden) lookup = lookup.not("owner_id", "in", hidden);
            const { data, error } = await lookup.maybeSingle();
            if (error) throw error;
            return { shots: await showShots(supabase, userId, data ? [data] : [], request.url) };
          }

          // One member's videos, as their profile lists them: home or profile-only alike.
          if (input.person) {
            const { personOwner } = await import("@/lib/people.server");
            const ownerId = await personOwner(supabase, input.person);
            const { blockedBy: blocks } = await import("@/lib/blocks.server");
            if (!ownerId || (await blocks(supabase, userId)).includes(ownerId)) return { shots: [] };
            const { data, error } = await supabase
              .from("neighborhood_videos")
              .select(SHOT_COLUMNS)
              .eq("owner_id", ownerId)
              .eq("status", "approved")
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(SHOT_LIMITS.shelf);
            if (error) throw error;
            return { shots: await showShots(supabase, userId, data, request.url) };
          }

          // The home row: only videos their posters chose to show there.
          let query = supabase
            .from("neighborhood_videos")
            .select(SHOT_COLUMNS)
            .eq("status", "approved")
            .eq("on_home", true);
          if (hidden) query = query.not("owner_id", "in", hidden);
          const zip = areaZip(input.zip);
          if (zip) query = query.ilike("zip", `${zip}%`);
          const term = searchTerm(input.q);
          if (term) {
            query = query.or(
              searchClause(term, input.by ?? "any", {
                names: ["title"],
                text: ["description"],
              }),
            );
          }
          if (input.full) {
            const after = afterClause(input.after, "created_at", true);
            if (after) query = query.or(after);
          }
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(SHOT_LIMITS.shelf);
          if (error) throw error;

          // The member's own shots still waiting for approval lead the row, for them only.
          let waiting: typeof data = [];
          if (userId && !zip && !input.full) {
            const own = await supabase
              .from("neighborhood_videos")
              .select(SHOT_COLUMNS)
              .eq("owner_id", userId)
              .eq("status", "pending")
              .eq("on_home", true)
              .order("created_at", { ascending: false })
              .limit(SHOT_LIMITS.waiting);
            if (own.error) throw own.error;
            waiting = own.data;
          }
          return {
            shots: await showShots(supabase, userId, [...waiting, ...data], request.url),
            next: input.full ? nextPage(data, SHOT_LIMITS.shelf, (row) => row.created_at) : null,
          };
        },
      }),
      // A video is too large to pass through this server, so the phone sends it straight to storage.
      apiPut({
        name: "startShot",
        input: NewShotUpload,
        output: VideoUpload,
        handler: async ({ input, supabase, userId }) => {
          const { count, error: countError } = await supabase
            .from("neighborhood_videos")
            .select("id", { count: "exact", head: true })
            .eq("owner_id", userId)
            .eq("status", "pending");
          if (countError) throw countError;
          if ((count ?? 0) >= SHOT_LIMITS.waiting)
            throw apiError(409, "You already have stories waiting for approval.");
          const { SHOT_BUCKET } = await import("@/lib/shots.server");
          const uploadId = `${crypto.randomUUID()}.${VIDEO_TYPES[input.type]}`;
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin.storage
            .from(SHOT_BUCKET)
            .createSignedUploadUrl(`${userId}/${uploadId}`);
          if (error) throw new Error(error.message);
          return { uploadUrl: data.signedUrl, uploadId };
        },
      }),
      apiPost({
        name: "submitShot",
        input: NewShot,
        output: Shot,
        handler: async ({ input, supabase, userId, request }) => {
          const { removeShotFiles, SHOT_COLUMNS, shotArrived, showShots, storeShotCover } =
            await import("@/lib/shots.server");
          const videoPath = `${userId}/${input.uploadId}`;
          const city = input.city ?? "";
          const zip = input.zip ?? "";
          if (!shotHasPlace(city, zip)) throw apiError(400, "Enter a city or postal code.");
          // Only a file that really arrived in the member's own folder becomes a shot.
          if (!(await shotArrived(userId, input.uploadId))) {
            await removeShotFiles(userId, [videoPath]);
            throw apiError(400, "The video didn't finish uploading or is too large.");
          }
          const { memberCountry, pinFor } = await import("@/lib/app-place.server");
          const country = await memberCountry(supabase, userId);
          const pin = await pinFor(city, zip, country);
          if (!pin) {
            await removeShotFiles(userId, [videoPath]);
            throw apiError(422, "We couldn't find that place on the map.");
          }
          // The stills are looked at first; a video that may not be shown is never stored as a shot.
          const { bytesOf, framesOf, scanPictures, SCAN_VIDEO_REFUSED } = await import("@/lib/media-scan.server");
          const cover = input.cover ? bytesOf(input.cover) : null;
          const stills = [...framesOf(input.frames), ...(cover ? [cover] : [])].slice(0, 4);
          // With no stills, or when the check cannot tell, the shot simply waits for approval as always.
          if (stills.length > 0 && (await scanPictures(stills)) === "refuse") {
            await removeShotFiles(userId, [videoPath]);
            throw apiError(400, SCAN_VIDEO_REFUSED);
          }
          const coverPath = input.cover
            ? await storeShotCover(userId, input.uploadId, input.cover)
            : null;
          // Written as the member: the database only lets them add their own shot, waiting for approval.
          const { data, error } = await supabase
            .from("neighborhood_videos")
            .insert({
              owner_id: userId,
              kind: input.kind,
              title: input.title,
              description: input.description ?? "",
              city,
              zip,
              country_code: country,
              lat: pin.lat,
              lng: pin.lng,
              duration_seconds: input.seconds,
              video_path: videoPath,
              thumbnail_path: coverPath,
              on_home: showsOnHome(input.onHome),
            })
            .select(SHOT_COLUMNS)
            .single();
          if (error) {
            await removeShotFiles(userId, [videoPath, coverPath]);
            throw error;
          }
          return (await showShots(supabase, userId, [data], request.url))[0]!;
        },
      }),
      apiDelete({
        name: "removeShot",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: row } = await supabase
            .from("neighborhood_videos")
            .select("video_path, thumbnail_path")
            .eq("id", input.id)
            .eq("owner_id", userId)
            .maybeSingle();
          if (!row) return { ok: true };
          const { error } = await supabase
            .from("neighborhood_videos")
            .delete()
            .eq("id", input.id)
            .eq("owner_id", userId);
          if (error) throw error;
          const { removeShotFiles } = await import("@/lib/shots.server");
          await removeShotFiles(userId, [row.video_path, row.thumbnail_path]);
          return { ok: true };
        },
      }),
    ),
  },
});
