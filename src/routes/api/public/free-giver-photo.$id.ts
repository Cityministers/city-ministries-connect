import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/free-giver-photo/$id")({
  server: {
    handlers: {
      OPTIONS: async () => {
        const { avatarHeaders } = await import("@/lib/avatar-photo.server");
        return new Response(null, { status: 204, headers: avatarHeaders });
      },
      GET: async ({ request, params }) => {
        const { serveAvatar } = await import("@/lib/avatar-photo.server");
        return serveAvatar(request, params.id, async (caller) => {
          // Read as the caller: only a listed item they may see names its giver.
          const { data, error } = await caller
            .from("church_free_items")
            .select("owner_id")
            .eq("id", params.id)
            .eq("status", "active")
            // An item given anonymously has no picture of its giver.
            .eq("anonymous", false)
            .maybeSingle();
          if (error) throw error;
          return data?.owner_id ?? null;
        });
      },
    },
  },
});
