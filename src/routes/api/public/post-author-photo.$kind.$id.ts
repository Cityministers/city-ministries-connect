import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/post-author-photo/$kind/$id")({
  server: {
    handlers: {
      OPTIONS: async () => {
        const { avatarHeaders } = await import("@/lib/avatar-photo.server");
        return new Response(null, { status: 204, headers: avatarHeaders });
      },
      GET: async ({ request, params }) => {
        const { serveAvatar } = await import("@/lib/avatar-photo.server");
        return serveAvatar(request, params.id, async (caller) => {
          // Read as the caller: only an active post they may see shows who posted it.
          if (params.kind === "need") {
            const { data, error } = await caller
              .from("user_needs")
              .select("owner_id")
              .eq("id", params.id)
              .eq("status", "active")
              .maybeSingle();
            if (error) throw error;
            return data?.owner_id ?? null;
          }
          if (params.kind === "prayer") {
            // An anonymous prayer has no picture.
            const { data, error } = await caller
              .from("prayers")
              .select("owner_id")
              .eq("id", params.id)
              .eq("status", "active")
              .eq("anonymous", false)
              .maybeSingle();
            if (error) throw error;
            return data?.owner_id ?? null;
          }
          return null;
        });
      },
    },
  },
});
