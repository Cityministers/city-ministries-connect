import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";

import { NewReport, REPORT_REASONS, reportTarget } from "@/lib/api-schemas/app-posting";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

/** A comment under a prayer the caller may see. Members read only their own comments, so the prayer is read as the caller first. */
async function prayerComment(
  supabase: SupabaseClient<Database>,
  userId: string,
  id: string,
): Promise<{ data: { id: string; owner_id: string; title: string } | null }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: comment } = await supabaseAdmin
    .from("post_comments")
    .select("id, user_id, body, post_id")
    .eq("id", id)
    .eq("post_type", "prayer")
    .maybeSingle();
  if (!comment) return { data: null };
  const { openPrayer } = await import("@/lib/prayer-responses.server");
  if (!(await openPrayer(supabase, userId, comment.post_id))) return { data: null };
  return { data: { id: comment.id, owner_id: comment.user_id, title: comment.body } };
}

export const Route = createFileRoute("/api/public/app-reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportPost",
        input: NewReport,
        output: z.object({ trackingCode: z.string() }),
        handler: async ({ input, supabase, userId, getUser }) => {
          // The member can only report what they can see: an active post, read as themselves.
          const found =
            input.kind === "prayerComment"
              ? await prayerComment(supabase, userId, input.id)
              : input.kind === "need"
              ? await supabase.from("user_needs").select("id, owner_id, title:short_title").eq("id", input.id).eq("status", "active").maybeSingle()
              : input.kind === "ministry"
                ? await supabase.from("user_ministries").select("id, owner_id, title:short_title").eq("id", input.id).eq("status", "active").maybeSingle()
                : input.kind === "free"
                  ? await supabase.from("church_free_items").select("id, owner_id, title").eq("id", input.id).eq("status", "active").maybeSingle()
                  : input.kind === "comment"
                    ? await supabase.from("event_comments").select("id, owner_id:author_id, title:body").eq("id", input.id).eq("status", "active").maybeSingle()
                  : input.kind === "freeComment"
                    ? await supabase.from("free_item_comments").select("id, owner_id:author_id, title:body").eq("id", input.id).eq("status", "active").maybeSingle()
                  : input.kind === "shotComment"
                    ? await supabase.from("shot_comments").select("id, owner_id:author_id, title:body").eq("id", input.id).eq("status", "active").maybeSingle()
                  : input.kind === "heartNote"
                    ? await supabase.from("agreement_reviews").select("id, owner_id:reviewer_id, title:note").eq("id", input.id).eq("status", "active").maybeSingle()
                  : input.kind === "shot"
                    ? await supabase.from("neighborhood_videos").select("id, owner_id, title").eq("id", input.id).eq("status", "approved").maybeSingle()
                  : await supabase.from("prayers").select("id, owner_id, title:short_title").eq("id", input.id).eq("status", "active").maybeSingle();
          if (!found.data) throw apiError(404, "This post is no longer available.");
          if (found.data.owner_id === userId) throw apiError(400, "You can delete your own post from your account page.");

          const user = await getUser();
          const { fileReport } = await import("@/lib/report.server");
          const trackingCode = await fileReport({
            reporterId: userId,
            reporterEmail: user?.email ?? "",
            reason: REPORT_REASONS[input.reason],
            details:
              input.kind === "prayer"
                ? `[Prayer: ${found.data.title ?? ""}] ${input.details}`
                : input.kind === "free"
                  ? `[Free item: ${found.data.title ?? ""}] ${input.details}`
                  : input.kind === "comment"
                    ? `[Event comment: ${(found.data.title ?? "").slice(0, 300)}] ${input.details}`
                  : input.kind === "freeComment"
                    ? `[Free item comment: ${(found.data.title ?? "").slice(0, 300)}] ${input.details}`
                  : input.kind === "prayerComment"
                    ? `[Prayer comment: ${(found.data.title ?? "").slice(0, 500)}] ${input.details}`
                  : input.kind === "shotComment"
                    ? `[Story comment: ${(found.data.title ?? "").slice(0, 300)}] ${input.details}`
                  : input.kind === "heartNote"
                    ? `[Hearts note: ${(found.data.title ?? "").slice(0, 300)}] ${input.details}`
                  : input.kind === "shot"
                    ? `[Story: ${(found.data.title ?? "").slice(0, 300)}] ${input.details}`
                  : input.details,
            targetType: reportTarget(input.kind),
            targetId: input.id,
            hide: input.kind,
          });
          return { trackingCode };
        },
      }),
    ),
  },
});
