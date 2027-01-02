import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/church-member-photo/$churchId/$ref")({
  server: {
    handlers: {
      OPTIONS: async () => {
        const { avatarHeaders } = await import("@/lib/avatar-photo.server");
        return new Response(null, { status: 204, headers: avatarHeaders });
      },
      GET: async ({ request, params }) => {
        const { serveAvatar } = await import("@/lib/avatar-photo.server");
        return serveAvatar(request, params.churchId, async (caller, callerId) => {
          // Checked on every request: a listed church, and someone the caller may see on its page.
          const { data: church, error } = await caller
            .from("churches")
            .select("id")
            .eq("id", params.churchId)
            .eq("status", "active")
            .maybeSingle();
          if (error) throw error;
          if (!church) return null;
          const { homeChurchMembers, memberRef } = await import("@/lib/church-members.server");
          const members = await homeChurchMembers(caller, callerId, church.id);
          for (const member of members)
            if ((await memberRef(church.id, member.id)) === params.ref) return member.id;
          return null;
        });
      },
    },
  },
});
