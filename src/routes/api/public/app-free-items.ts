import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import { FreeDecision, FreeListing, freeStartsAs, giverShown, NewFreeItem } from "@/lib/api-schemas/app-church";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import { giverPhotoUrl } from "@/lib/api-schemas/app-free";
import { ownAvatarPath } from "@/lib/api-schemas/app-ministers";
import {
  afterClause,
  AreaDetailInput,
  areaZip,
  nextPage,
  PageInput,
  SearchInput,
  searchClause,
  searchTerm,
} from "@/lib/api-schemas/app-search";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-free-items")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFreeItems",
        summary: "The community free board: the newest things members are giving away to everyone.",
        public: true,
        input: AreaDetailInput.extend({ ...SearchInput.shape, ...PageInput.shape }),
        output: z.object({ items: z.array(FreeListing), next: z.string().nullable().optional() }),
        handler: async ({ input, supabase, userId, request }) => {
          // Row-level security leaves out items in a Free section the caller may not see.
          let query = supabase
            .from("church_free_items")
            .select("id, owner_id, church_id, title, description, photo_path, city, zip, anonymous, created_at")
            .eq("status", "active");
          // A church's own board is on its page, not on the shelf; one of its items still opens by id.
          if (!input.id) query = query.is("church_id", null).neq("audience", "profile");
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));
          if (hidden) query = query.not("owner_id", "in", hidden);
          const zip = areaZip(input.zip);
          if (input.id) query = query.eq("id", input.id);
          else if (zip) query = query.ilike("zip", `${zip}%`);
          const term = input.id ? "" : searchTerm(input.q);
          if (term) {
            query = query.or(
              searchClause(term, input.by ?? "any", {
                names: ["title"],
                text: ["description"],
              }),
            );
          }
          if (!input.id) {
            const after = afterClause(input.after, "created_at", true);
            if (after) query = query.or(after);
          }
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .limit(30);
          if (error) throw error;

          const ownerIds = [...new Set(data.map((row) => row.owner_id))];
          const churchIds = [...new Set(data.map((row) => row.church_id).filter((id): id is string => Boolean(id)))];
          const [profiles, churches] = await Promise.all([
            ownerIds.length
              ? supabase.from("profiles").select("id, display_name, avatar_url").in("id", ownerIds)
              : Promise.resolve({ data: [] }),
            churchIds.length
              ? supabase.from("churches").select("id, name, city, zip").in("id", churchIds)
              : Promise.resolve({ data: [] }),
          ]);
          const nameById = new Map((profiles.data ?? []).map((p) => [p.id, p.display_name]));
          const churchById = new Map((churches.data ?? []).map((c) => [c.id, c]));
          const { signFreePhotos } = await import("@/lib/free-items.server");
          const photoById = await signFreePhotos(data);
          const facedOwners = new Set(
            (profiles.data ?? []).filter((p) => ownAvatarPath(p.id, p.avatar_url)).map((p) => p.id),
          );
          const { freeCounts } = await import("@/lib/free-items.server");
          const ids = data.map((row) => row.id);
          const counts = await freeCounts(ids);
          // Read as the member: the database returns only their own Amens.
          const { data: mine } =
            userId && ids.length
              ? await supabase.from("free_item_amens").select("item_id").in("item_id", ids)
              : { data: [] };
          const amened = new Set((mine ?? []).map((a) => a.item_id));
          const { personRefs } = await import("@/lib/people.server");
          const refs = await personRefs(
            supabase,
            data.filter((row) => !row.anonymous).map((row) => row.owner_id),
          );

          return {
            next: input.id ? null : nextPage(data, 30, (row) => row.created_at),
            items: data.map((row) => {
              const church = row.church_id ? churchById.get(row.church_id) : undefined;
              return {
                id: row.id,
                title: row.title,
                description: row.description,
                giver: giverShown(row.anonymous, nameById.get(row.owner_id)),
                anonymous: row.anonymous,
                personId: row.anonymous ? null : (refs.get(row.owner_id) ?? null),
                mine: row.owner_id === userId,
                photoUrl: photoById.get(row.id) ?? null,
                place: church ? placeLabel(church.city, church.zip) : placeLabel(row.city, row.zip),
                church: church ? { id: church.id, name: church.name } : null,
                // Pictures are for signed-in members, as in People offering to serve.
                giverPhotoUrl:
                  userId && !row.anonymous && facedOwners.has(row.owner_id)
                    ? giverPhotoUrl(row.id, request.url)
                    : null,
                amens: counts.get(row.id)?.amens ?? 0,
                amened: amened.has(row.id),
                comments: counts.get(row.id)?.comments ?? 0,
              };
            }),
          };
        },
      }),
      apiPost({
        name: "offerFreeItem",
        summary:
          "A member offers something at no cost: on the community board at once, or on a church's board, where it waits for that church's approval.",
        input: NewFreeItem,
        output: z.object({ id: z.uuid(), pending: z.boolean() }),
        handler: async ({ input, supabase, userId, getUser }) => {
          // The same rule as posting a need: only a confirmed email may post.
          const user = await getUser();
          if (!user?.emailVerified) throw apiError(403, "Confirm your email before posting a free item.");
          let city = "";
          let zip = "";
          let church: { owner_id: string; name: string } | null = null;
          // "Church only" puts the item on the giver's Home Church board, under that board's own rules.
          const { audienceOf } = await import("@/lib/audience.server");
          const where = await audienceOf(supabase, userId, input.churchId ? undefined : input.audience);
          const churchId = input.churchId ?? where.churchId ?? undefined;
          if (churchId) {
            const { data } = await supabase
              .from("churches")
              .select("owner_id, name")
              .eq("id", churchId)
              .eq("status", "active")
              .maybeSingle();
            if (!data) throw apiError(404, "This church is no longer listed.");
            church = data;
          } else {
            const { data: me } = await supabase.from("profiles").select("city, zip").eq("id", userId).maybeSingle();
            city = (me?.city ?? "").slice(0, 80);
            zip = (me?.zip ?? "").slice(0, 20);
          }
          const status = freeStartsAs(church?.owner_id ?? null, userId);
          const { storeFreePhoto, removeFreePhoto } = await import("@/lib/free-items.server");
          // No photo, no post: the photo is looked at before anything is stored.
          const photoPath = await storeFreePhoto(userId, input.photo);
          if (!photoPath) throw apiError(400, "That photo could not be used. Choose a different one.");
          const { data, error } = await supabase
            .from("church_free_items")
            .insert({
              church_id: churchId ?? null,
              audience: where.audience === "profile" ? "profile" : "public",
              owner_id: userId,
              title: input.title,
              description: input.description,
              photo_path: photoPath,
              anonymous: input.anonymous ?? false,
              city,
              zip,
              status,
            })
            .select("id")
            .single();
          if (error) await removeFreePhoto(photoPath);
          // The database keeps a members-only board closed to everyone else.
          if (error?.code === "42501") throw apiError(403, "Only members of this church can offer something here.");
          if (error?.code === "23503") throw apiError(404, "This church is no longer listed.");
          if (error) throw error;
          if (church && status === "pending") {
            const { notifyUser } = await import("@/lib/social.server");
            await notifyUser({
              userId: church.owner_id,
              actorId: userId,
              kind: "church_post",
              title: "Someone wants to give something away",
              body: `"${input.title}" is waiting for your approval on ${church.name}'s Free board.`,
              link: `/church/${churchId}`,
            });
          }
          return { id: data.id, pending: status === "pending" };
        },
      }),
      apiPatch({
        name: "decideFreeItem",
        summary: "The church, or one of its moderators, approves or declines an item waiting for its Free board.",
        input: FreeDecision,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: item } = await supabase
            .from("church_free_items")
            .select("id, owner_id, church_id, title, photo_path")
            .eq("id", input.id)
            .eq("status", "pending")
            .maybeSingle();
          if (!item?.church_id) throw apiError(404, "This item is no longer waiting.");
          const { churchStaff } = await import("@/lib/church-board.server");
          const staffed = await churchStaff(supabase, userId, item.church_id);
          if (!staffed) throw apiError(403, "Only the church can decide this.");
          const church = staffed.church;

          // Members can only ever set an item to taken, so the approval itself is privileged: it runs after
          // the church check above and touches this one item only while it is still waiting.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const changed =
            input.decision === "approve"
              ? await supabaseAdmin
                  .from("church_free_items")
                  .update({ status: "active", updated_at: new Date().toISOString() })
                  .eq("id", item.id)
                  .eq("church_id", item.church_id)
                  .eq("status", "pending")
                  .select("id")
              : await supabaseAdmin
                  .from("church_free_items")
                  .delete()
                  .eq("id", item.id)
                  .eq("church_id", item.church_id)
                  .eq("status", "pending")
                  .select("id");
          if (changed.error) throw changed.error;
          if (changed.data.length === 0) throw apiError(404, "This item is no longer waiting.");

          if (input.decision === "decline") {
            const { ownPhoto } = await import("@/lib/api-schemas/app-church");
            const path = ownPhoto(item.photo_path, item.owner_id);
            if (path) {
              const { removeFreePhoto } = await import("@/lib/free-items.server");
              await removeFreePhoto(path);
            }
          }
          const { notifyUser } = await import("@/lib/social.server");
          await notifyUser({
            userId: item.owner_id,
            actorId: userId,
            kind: "church_post",
            title:
              input.decision === "approve"
                ? `${church.name} approved your free item`
                : `${church.name} did not list your free item`,
            body:
              input.decision === "approve"
                ? `"${item.title}" is now on the church's Free board.`
                : `"${item.title}" was not added to the church's Free board. You can still post it on the community board.`,
            link: `/church/${item.church_id}`,
          });
          return { ok: true };
        },
      }),
      apiDelete({
        name: "closeFreeItem",
        summary: "Takes an item off a board: its giver marks it as taken or withdraws it while it waits, or the church or one of its moderators removes it.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // Row-level security lets only the giver and the church's owner change an item.
          const { data, error } = await supabase
            .from("church_free_items")
            .update({ status: "taken", updated_at: new Date().toISOString() })
            .eq("id", input.id)
            .in("status", ["active", "pending"])
            .select("id");
          if (error) throw error;
          if (data.length > 0) return { ok: true };

          // A moderator has no write right of their own: after the staff check, the server takes this
          // one item off this one church's board. It can only ever become taken.
          const { data: item } = await supabase
            .from("church_free_items")
            .select("id, church_id")
            .eq("id", input.id)
            .in("status", ["active", "pending"])
            .maybeSingle();
          if (!item?.church_id) throw apiError(404, "This item is no longer listed.");
          const { churchStaff } = await import("@/lib/church-board.server");
          if (!(await churchStaff(supabase, userId, item.church_id)))
            throw apiError(404, "This item is no longer listed.");
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const taken = await supabaseAdmin
            .from("church_free_items")
            .update({ status: "taken", updated_at: new Date().toISOString() })
            .eq("id", item.id)
            .eq("church_id", item.church_id)
            .in("status", ["active", "pending"])
            .select("id");
          if (taken.error) throw taken.error;
          if (taken.data.length === 0) throw apiError(404, "This item is no longer listed.");
          return { ok: true };
        },
      }),
    ),
  },
});
