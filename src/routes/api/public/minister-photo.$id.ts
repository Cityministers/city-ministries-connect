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
        // The person is named by an active ministry, or by a member reference when they have none.
        return serveAvatar(request, params.id, async (caller) => {
          const { personOwner } = await import("@/lib/people.server");
          return personOwner(caller, params.id);
        });
      },
    },
  },
});
