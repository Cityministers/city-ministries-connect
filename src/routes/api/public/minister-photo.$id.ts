import { createClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ApiAuthError, authenticateApiRequest } from "@/lib/api-auth.server";
import { ownAvatarPath } from "@/lib/api-schemas/app-ministers";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export const Route = createFileRoute("/api/public/minister-photo/$id")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers }),
      GET: async ({ request, params }) => {
        const missing = () => new Response(null, { status: 404, headers });
        try {
          const identity = await authenticateApiRequest(request);
          if (!identity.userId) throw new ApiAuthError("Sign-in required");
          if (!z.uuid().safeParse(params.id).success) return missing();
          const token = await identity.getDataAccessToken();
          const url = process.env["SUPABASE_URL"];
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
          if (!url || !key || !token) throw new Error("Missing image service configuration");
          const caller = createClient(url, key, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: post, error: postError } = await caller
            .from("user_ministries")
            .select("owner_id")
            .eq("id", params.id)
            .eq("status", "active")
            .maybeSingle();
          if (postError) throw postError;
          if (!post) return missing();
          const { blockedBy } = await import("@/lib/blocks.server");
          if ((await blockedBy(caller, identity.userId)).includes(post.owner_id)) return missing();
          const { data: profile, error: profileError } = await caller
            .from("profiles")
            .select("avatar_url")
            .eq("id", post.owner_id)
            .maybeSingle();
          if (profileError) throw profileError;
          const path = ownAvatarPath(post.owner_id, profile?.avatar_url);
          if (!path) return missing();
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: signed, error: signError } = await supabaseAdmin.storage
            .from("ministry-avatars")
            .createSignedUrl(path, 60);
          if (signError) throw signError;
          if (!signed) return missing();
          const image = await fetch(signed.signedUrl);
          const type = image.headers.get("content-type")?.split(";")[0] ?? "";
          if (
            !image.ok ||
            !["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].includes(type)
          ) {
            await image.body?.cancel();
            return missing();
          }
          return new Response(image.body, { headers: { ...headers, "Content-Type": type } });
        } catch (error) {
          if (error instanceof ApiAuthError)
            return new Response(null, { status: error.status, headers });
          console.error(
            "Minister photo failed",
            error instanceof Error ? error.message : "Unknown error",
          );
          return new Response(null, { status: 500, headers });
        }
      },
    },
  },
});
