import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { ApiAuthError, authenticateApiRequest } from "@/lib/api-auth.server";
import { ownAvatarPath } from "@/lib/api-schemas/app-ministers";

export const avatarHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

/**
 * Serves a member's profile picture under the id of something they posted. `findOwner` reads that
 * post as the caller, so a post the caller may not see has no picture; blocked members have none.
 */
export async function serveAvatar(
  request: Request,
  id: string,
  findOwner: (caller: SupabaseClient<Database>, callerId: string) => Promise<string | null>,
): Promise<Response> {
  const headers = avatarHeaders;
  const missing = () => new Response(null, { status: 404, headers });
  try {
    const identity = await authenticateApiRequest(request);
    if (!identity.userId) throw new ApiAuthError("Sign-in required");
    if (!z.uuid().safeParse(id.replace(/^u\./, "")).success) return missing();
    const token = await identity.getDataAccessToken();
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key || !token) throw new Error("Missing image service configuration");
    const caller = createClient<Database>(url, key, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const ownerId = await findOwner(caller, identity.userId);
    if (!ownerId) return missing();
    const { blockedBy } = await import("@/lib/blocks.server");
    if ((await blockedBy(caller, identity.userId)).includes(ownerId)) return missing();
    const { data: profile, error: profileError } = await caller
      .from("profiles")
      .select("avatar_url")
      .eq("id", ownerId)
      .maybeSingle();
    if (profileError) throw profileError;
    const path = ownAvatarPath(ownerId, profile?.avatar_url);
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
    if (error instanceof ApiAuthError) return new Response(null, { status: error.status, headers });
    console.error("Profile picture failed", error instanceof Error ? error.message : "Unknown error");
    return new Response(null, { status: 500, headers });
  }
}
