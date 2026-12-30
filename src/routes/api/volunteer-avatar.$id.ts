import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/volunteer-avatar/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
        if (!z.string().uuid().safeParse(params.id).success) return missing();
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // Only the photo of an existing volunteer entry is public, not arbitrary profiles/files.
        const { data: signup } = await supabaseAdmin.from("volunteer_signups")
          .select("user_id").eq("id", params.id).maybeSingle();
        if (!signup?.user_id) return missing();
        const { data: profile } = await supabaseAdmin.from("profiles")
          .select("avatar_url").eq("id", signup.user_id).maybeSingle();
        let path = profile?.avatar_url;
        if (!path) return missing();
        if (/^https?:\/\//i.test(path)) {
          const marker = "/ministry-avatars/";
          const start = path.indexOf(marker);
          if (start < 0) return missing();
          path = decodeURIComponent(path.slice(start + marker.length).split("?")[0] ?? "");
        }
        if (!path.startsWith(`${signup.user_id}/`) || path.includes("..")) return missing();
        const { data: signed } = await supabaseAdmin.storage.from("ministry-avatars").createSignedUrl(path, 60);
        if (!signed) return missing();
        // Fetch the trusted storage address on the server; never redirect to its account-scoped URL.
        const image = await fetch(signed.signedUrl);
        const type = image.headers.get("content-type")?.split(";")[0] ?? "";
        if (!image.ok || !["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].includes(type)) {
          await image.body?.cancel();
          return missing();
        }
        return new Response(image.body, { headers: {
          "Content-Type": type,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        } });
      },
    },
  },
});