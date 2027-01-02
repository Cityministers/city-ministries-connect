import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  BoardDecision,
  ChurchBoard,
  managesMembers,
  MemberRef,
  MemberRoleChange,
} from "@/lib/api-schemas/app-church-board";
import { ChurchRef } from "@/lib/api-schemas/app-church";
import { placeLabel } from "@/lib/api-schemas/app-feed";
import { prayerAuthor } from "@/lib/api-schemas/app-posting";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-church-board")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getChurchBoard",
        summary: "What a church and its moderators look after: waiting posts and prayers, the board, requests and members.",
        input: ChurchRef,
        output: ChurchBoard,
        handler: async ({ input, supabase, userId }) => {
          const { churchStaff, joinRequests } = await import("@/lib/church-board.server");
          const staffed = await churchStaff(supabase, userId, input.churchId);
          if (!staffed) throw apiError(403, "Only the church and its moderators can open its board.");

          // Read as the caller: the database hands these rows only to the church and its moderators.
          const [links, prayers, members, requests] = await Promise.all([
            supabase
              .from("church_posts")
              .select("id, post_type, post_id, requested_by, status")
              .eq("church_id", input.churchId)
              .in("status", ["pending", "approved"])
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(300),
            supabase
              .from("prayers")
              .select("id, owner_id, short_title, body, city, zip, anonymous")
              .eq("church_id", input.churchId)
              .eq("status", "pending")
              .order("created_at", { ascending: true })
              .order("id", { ascending: true })
              .limit(100),
            supabase
              .from("church_members")
              .select("id, user_id, role, created_at")
              .eq("church_id", input.churchId)
              .eq("status", "approved")
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(500),
            joinRequests(supabase, input.churchId),
          ]);
          if (links.error) throw links.error;
          if (prayers.error) throw prayers.error;
          if (members.error) throw members.error;

          const ministryIds = links.data.filter((l) => l.post_type === "ministry").map((l) => l.post_id);
          const needIds = links.data.filter((l) => l.post_type === "need").map((l) => l.post_id);
          const [ministries, needs] = await Promise.all([
            ministryIds.length
              ? supabase
                  .from("user_ministries")
                  .select("id, short_title, title, description, city, zip")
                  .in("id", ministryIds)
                  .eq("status", "active")
              : Promise.resolve({ data: [], error: null }),
            needIds.length
              ? supabase
                  .from("user_needs")
                  .select("id, short_title, title, description, city, zip")
                  .in("id", needIds)
                  .eq("status", "active")
              : Promise.resolve({ data: [], error: null }),
          ]);
          if (ministries.error) throw ministries.error;
          if (needs.error) throw needs.error;
          const postById = new Map([...(ministries.data ?? []), ...(needs.data ?? [])].map((p) => [p.id, p]));

          const people = [
            ...new Set([
              ...links.data.map((l) => l.requested_by),
              ...prayers.data.filter((p) => !p.anonymous).map((p) => p.owner_id),
              ...members.data.map((m) => m.user_id),
            ]),
          ];
          const { data: profiles } = people.length
            ? await supabase.from("profiles").select("id, display_name").in("id", people)
            : { data: [] };
          const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name?.trim() || null]));

          const asRequest = (status: string) =>
            links.data.flatMap((l) => {
              const post = postById.get(l.post_id);
              if (l.status !== status || !post || l.post_type === "prayer") return [];
              return [
                {
                  linkId: l.id,
                  kind: l.post_type,
                  postId: l.post_id,
                  title: post.short_title || post.title || "",
                  body: post.description ?? "",
                  poster: nameById.get(l.requested_by) ?? "A neighbor",
                  place: placeLabel(post.city, post.zip),
                },
              ];
            });

          return {
            churchName: staffed.church.name,
            role: staffed.role,
            waiting: asRequest("pending"),
            listed: asRequest("approved"),
            prayers: prayers.data.map((p) => ({
              id: p.id,
              title: p.short_title ?? "",
              body: p.body ?? "",
              author: prayerAuthor(p.anonymous, nameById.get(p.owner_id)),
              place: placeLabel(p.city, p.zip),
            })),
            requests,
            members: members.data.map((m) => ({
              id: m.id,
              name: nameById.get(m.user_id) ?? "A neighbor",
              role: m.role === "moderator" ? ("moderator" as const) : ("member" as const),
              since: new Date(m.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "decideBoardPost",
        summary: "The church or a moderator lists, declines or takes down a post on the Ministry Board.",
        input: BoardDecision,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { decideBoardPost } = await import("@/lib/church-board.server");
          const result = await decideBoardPost(supabase, userId, input);
          if (result === "not-staff") throw apiError(403, "Only the church and its moderators can decide this.");
          if (result === "gone") throw apiError(404, "That request is no longer there.");
          return { ok: true };
        },
      }),
      apiPatch({
        name: "setChurchMemberRole",
        summary: "The church itself makes a member a moderator, or an ordinary member again.",
        input: MemberRoleChange,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { churchStaff } = await import("@/lib/church-board.server");
          const staffed = await churchStaff(supabase, userId, input.churchId);
          if (!managesMembers(staffed?.role ?? null)) throw apiError(403, "Only the church can choose its moderators.");
          const { data: member, error } = await supabase
            .from("church_members")
            .update({ role: input.role })
            .eq("id", input.memberId)
            .eq("church_id", input.churchId)
            .eq("status", "approved")
            .select("user_id")
            .maybeSingle();
          if (error) throw error;
          if (!member) throw apiError(404, "That member is not part of this church anymore.");
          if (input.role === "moderator") {
            const { notifyUser } = await import("@/lib/social.server");
            await notifyUser({
              userId: member.user_id,
              actorId: userId,
              kind: "church_post",
              title: `${staffed!.church.name} made you a moderator`,
              body: "You can now help run the church's board: posts, prayers, free items, join requests and events.",
              link: `/church-board/${input.churchId}`,
            });
          }
          return { ok: true };
        },
      }),
      apiDelete({
        name: "removeChurchMember",
        summary: "The church itself removes a member.",
        input: MemberRef,
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { churchStaff } = await import("@/lib/church-board.server");
          const staffed = await churchStaff(supabase, userId, input.churchId);
          if (!managesMembers(staffed?.role ?? null)) throw apiError(403, "Only the church can remove a member.");
          const { data, error } = await supabase
            .from("church_members")
            .delete()
            .eq("id", input.memberId)
            .eq("church_id", input.churchId)
            .select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "That member is not part of this church anymore.");
          return { ok: true };
        },
      }),
    ),
  },
});
