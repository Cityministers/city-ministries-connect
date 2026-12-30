import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/minister-photo/$id")({
  server: {
    handlers: {
      OPTIONS: async () => {
        const { avatarHeaders } = await import("@/lib/avatar-photo.server");
        return new Response(null, { status: 204, headers: avatarHeaders });
      },
      GET: async ({ request, params }) => {
        const { serveAvatar } = await import("@/lib/avatar-photo.server");
        return serveAvatar(request, params.id, async (caller) => {
          const { data, error } = await caller
            .from("user_ministries")
            .select("owner_id")
            .eq("id", params.id)
            .eq("status", "active")
            .maybeSingle();
          if (error) throw error;
          return data?.owner_id ?? null;
        });
      },
    },
  },
});
