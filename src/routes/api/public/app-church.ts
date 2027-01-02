import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { exceptOwners } from "@/lib/api-schemas/app-blocks";
import {
  ChurchProfile,
  ChurchRef,
  ChurchSections,
  churchMemberPhotoUrl,
  mediaPaths,
  membershipOf,
  sectionVisible,
} from "@/lib/api-schemas/app-church";
import { staffRole } from "@/lib/api-schemas/app-church-board";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost, withoutUndefined } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-church")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getChurch",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: ChurchProfile,
        handler: async ({ input, supabase, userId, request }) => {
          const { data: row, error } = await supabase
            .from("churches")
            .select(
              "id, owner_id, name, description, icon_id, avatar_url, gallery, address, city, zip, lat, lng, service_times, phone, website, status, board_public, free_public",
            )
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          // A church that is off the map is still its owner's to open.
          if (!row || (row.status !== "active" && row.owner_id !== userId)) {
            throw apiError(404, "This church is no longer listed.");
          }

          const { data: mine } =
            userId && row.owner_id !== userId
              ? await supabase
                  .from("church_members")
                  .select("status, role")
                  .eq("church_id", row.id)
                  .eq("user_id", userId)
                  .maybeSingle()
              : { data: null };
          const membership = membershipOf(row.owner_id, userId, mine?.status);
          const role = staffRole(row.owner_id, userId, mine);
          const boardVisible = sectionVisible(row.board_public, membership);
          const freeVisible = sectionVisible(row.free_public, membership);

          // A signed-in member never sees posts from someone they blocked.
          const { blockedBy } = await import("@/lib/blocks.server");
          const hidden = exceptOwners(await blockedBy(supabase, userId));

          // Read as the caller: the database itself keeps a members-only board from everyone else.
          const { data: links } = boardVisible
            ? await supabase
                .from("church_posts")
                .select("post_type, post_id")
                .eq("church_id", row.id)
                .eq("status", "approved")
                .order("created_at", { ascending: false })
                .order("id", { ascending: true })
                .limit(100)
            : { data: [] };
          const ministryIds = (links ?? []).filter((l) => l.post_type === "ministry").map((l) => l.post_id);
          const needIds = (links ?? []).filter((l) => l.post_type === "need").map((l) => l.post_id);

          let ministryQuery = supabase
            .from("user_ministries")
            .select("id, owner_id, short_title, title, description, icon_id")
            .in("id", ministryIds)
            .eq("status", "active");
          let needQuery = supabase
            .from("user_needs")
            .select("id, owner_id, short_title, title, description")
            .in("id", needIds)
            .eq("status", "active");
          let freeQuery = supabase
            .from("church_free_items")
            .select("id, owner_id, title, description, photo_path, anonymous")
            .eq("church_id", row.id)
            .eq("status", "active");
          if (hidden) {
            ministryQuery = ministryQuery.not("owner_id", "in", hidden);
            needQuery = needQuery.not("owner_id", "in", hidden);
            freeQuery = freeQuery.not("owner_id", "in", hidden);
          }
          // Row-level security hands the church every waiting item and a giver only their own.
          const { data: offered } = userId
            ? await supabase
                .from("church_free_items")
                .select("id, owner_id, title, description, photo_path, anonymous")
                .eq("church_id", row.id)
                .eq("status", "pending")
                .order("created_at", { ascending: true })
                .order("id", { ascending: true })
                .limit(100)
            : { data: [] };
          const [ministries, needs, free, waiting, waitingPosts, waitingPrayers] = await Promise.all([
            ministryIds.length ? ministryQuery : Promise.resolve({ data: [], error: null }),
            needIds.length ? needQuery : Promise.resolve({ data: [], error: null }),
            freeVisible
              ? freeQuery.order("created_at", { ascending: false }).order("id", { ascending: true }).limit(100)
              : Promise.resolve({ data: [], error: null }),
            role
              ? supabase
                  .from("church_members")
                  .select("id", { count: "exact", head: true })
                  .eq("church_id", row.id)
                  .eq("status", "pending")
              : Promise.resolve({ count: 0 }),
            role
              ? supabase
                  .from("church_posts")
                  .select("id", { count: "exact", head: true })
                  .eq("church_id", row.id)
                  .eq("status", "pending")
              : Promise.resolve({ count: 0 }),
            role
              ? supabase
                  .from("prayers")
                  .select("id", { count: "exact", head: true })
                  .eq("church_id", row.id)
                  .eq("status", "pending")
              : Promise.resolve({ count: 0 }),
          ]);
          if (ministries.error) throw ministries.error;
          if (needs.error) throw needs.error;
          if (free.error) throw free.error;

          const ownerIds = [
            ...new Set(
              [...(ministries.data ?? []), ...(needs.data ?? []), ...(free.data ?? []), ...(offered ?? [])].map(
                (p) => p.owner_id,
              ),
            ),
          ];
          const { data: profiles } = ownerIds.length
            ? await supabase.from("profiles").select("id, display_name").in("id", ownerIds)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));

          const { signFreePhotos } = await import("@/lib/free-items.server");
          const photoById = await signFreePhotos([...(free.data ?? []), ...(offered ?? [])]);
          const media = mediaPaths(row.avatar_url, row.gallery);

          // Who chose this church as their Home Church: for signed-in members, minus anyone they blocked.
          const { homeChurchMembers, memberRef } = await import("@/lib/church-members.server");
          const { ownAvatarPath } = await import("@/lib/api-schemas/app-ministers");
          const { personRefs } = await import("@/lib/people.server");
          const members = row.status === "active" ? await homeChurchMembers(supabase, userId, row.id) : [];
          const memberPages = await personRefs(supabase, members.map((m) => m.id));
          const people = await Promise.all(
            members.map(async (m) => {
              const ref = await memberRef(row.id, m.id);
              return {
                ref,
                name: m.display_name?.trim() || "A member",
                photoUrl: ownAvatarPath(m.id, m.avatar_url) ? churchMemberPhotoUrl(row.id, ref, request.url) : null,
                personId: m.id === userId ? null : (memberPages.get(m.id) ?? null),
                me: m.id === userId,
              };
            }),
          );
          const { signChurchMedia } = await import("@/lib/church-profile.server");
          const urlByPath = await signChurchMedia(media.map((m) => m.path));

          return {
            church: {
              id: row.id,
              name: row.name,
              description: row.description ?? "",
              place: placeLabel(row.city, row.zip),
              address: row.address || null,
              serviceTimes: row.service_times || null,
              phone: row.phone || null,
              website: row.website || null,
              iconId: row.icon_id ?? null,
              lat: row.lat,
              lng: row.lng,
            },
            media: media
              .map((m) => ({ url: urlByPath.get(m.path) ?? "", kind: m.kind }))
              .filter((m) => m.url.length > 0),
            membership,
            board: {
              open: row.board_public,
              visible: boardVisible,
              posts: [
                ...(ministries.data ?? []).map((p) => ({
                  kind: "ministry" as const,
                  id: p.id,
                  title: p.short_title || p.title || "",
                  body: p.description ?? "",
                  author: nameById.get(p.owner_id) ?? null,
                  wayId: p.icon_id ?? null,
                })),
                ...(needs.data ?? []).map((p) => ({
                  kind: "need" as const,
                  id: p.id,
                  title: p.short_title || p.title || "",
                  body: p.description ?? "",
                  author: nameById.get(p.owner_id) ?? null,
                  wayId: null,
                })),
              ],
            },
            free: {
              open: row.free_public,
              visible: freeVisible,
              canAdd: freeVisible,
              canApprove: role !== null,
              waiting: (offered ?? []).map((item) => ({
                id: item.id,
                title: item.title,
                description: item.description,
                giver: nameById.get(item.owner_id) ?? null,
                mine: item.owner_id === userId,
                photoUrl: photoById.get(item.id) ?? null,
              })),
              items: (free.data ?? []).map((item) => ({
                id: item.id,
                title: item.title,
                description: item.description,
                giver: item.anonymous ? null : (nameById.get(item.owner_id) ?? null),
                anonymous: item.anonymous,
                mine: item.owner_id === userId,
                photoUrl: photoById.get(item.id) ?? null,
              })),
            },
            members: { visible: userId !== null, people, mine: people.some((p) => p.me) },
            requests: waiting.count ?? 0,
            manage: role
              ? {
                  role,
                  waiting: (waiting.count ?? 0) + (waitingPosts.count ?? 0) + (waitingPrayers.count ?? 0),
                }
              : null,
          };
        },
      }),
      apiPost({
        name: "requestToJoinChurch",
        input: ChurchRef,
        output: z.object({ membership: z.enum(["pending", "member", "owner"]) }),
        handler: async ({ input, supabase, userId }) => {
          const { requestToJoinChurch } = await import("@/lib/church-profile.server");
          const status = await requestToJoinChurch(supabase, userId, input.churchId);
          if (status === "missing") throw apiError(404, "This church is no longer listed.");
          return { membership: status === "approved" ? ("member" as const) : status };
        },
      }),
      apiDelete({
        name: "leaveChurch",
        summary: "Withdraws a request to join, or leaves a church the member belongs to.",
        input: ChurchRef,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("church_members")
            .delete()
            .eq("church_id", input.churchId)
            .eq("user_id", userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
      apiPatch({
        name: "updateChurchSections",
        summary: "The church chooses whether its Ministry Board and Free section are open to everyone.",
        input: ChurchSections,
        output: z.object({ boardPublic: z.boolean(), freePublic: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const changes = withoutUndefined({ board_public: input.boardPublic, free_public: input.freePublic });
          const mine = () => supabase.from("churches");
          const { data, error } =
            Object.keys(changes).length > 0
              ? await mine()
                  .update(changes)
                  .eq("id", input.churchId)
                  .eq("owner_id", userId)
                  .select("board_public, free_public")
                  .maybeSingle()
              : await mine()
                  .select("board_public, free_public")
                  .eq("id", input.churchId)
                  .eq("owner_id", userId)
                  .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(403, "Only the church can change this.");
          return { boardPublic: data.board_public, freePublic: data.free_public };
        },
      }),
    ),
  },
});
