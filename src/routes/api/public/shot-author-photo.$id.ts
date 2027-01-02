import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/shot-author-photo/$id")({
  server: {
    handlers: {
      OPTIONS: async () => {
        const { avatarHeaders } = await import("@/lib/avatar-photo.server");
        return new Response(null, { status: 204, headers: avatarHeaders });
      },
      GET: async ({ request, params }) => {
        const { serveAvatar } = await import("@/lib/avatar-photo.server");
        return serveAvatar(request, params.id, async (caller) => {
          // Read as the caller: only an approved shot they may see names its poster.
          const { data, error } = await caller
            .from("neighborhood_videos")
            .select("owner_id")
            .eq("id", params.id)
            .eq("status", "approved")
            .maybeSingle();
          if (error) throw error;
          return data?.owner_id ?? null;
        });
      },
    },
  },
});
