import { supabaseAdmin } from "@/integrations/supabase/client.server";

function makeTrackingCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `CM-${code}`;
}

/**
 * Files a report for the review team and hides the reported post from public view straight
 * away, pending review. The website's report page and the phone app both end here.
 */
export async function fileReport(report: {
  reporterId?: string | null;
  reporterEmail: string;
  reason: string;
  details: string;
  targetType: "need" | "ministry" | "other";
  targetId: string | null;
  hide: "need" | "ministry" | "prayer" | "free" | "comment" | "freeComment" | "shot" | "shotComment" | "heartNote" | "prayerComment" | null;
}): Promise<string> {
  const trackingCode = makeTrackingCode();
  const { error } = await supabaseAdmin.from("abuse_reports").insert({
    tracking_code: trackingCode,
    reporter_id: report.reporterId ?? null,
    reporter_email: report.reporterEmail,
    reason: report.reason,
    details: report.details,
    target_type: report.targetType,
    target_id: report.targetId,
  });
  if (error) throw new Error(error.message);

  if (report.targetId && report.hide) {
    if (report.hide === "need") await supabaseAdmin.from("user_needs").update({ status: "hidden" }).eq("id", report.targetId);
    else if (report.hide === "ministry") await supabaseAdmin.from("user_ministries").update({ status: "hidden" }).eq("id", report.targetId);
    else if (report.hide === "free") await supabaseAdmin.from("church_free_items").update({ status: "hidden" }).eq("id", report.targetId);
    else if (report.hide === "comment") await supabaseAdmin.from("event_comments").update({ status: "hidden" }).eq("id", report.targetId);
    else if (report.hide === "freeComment") await supabaseAdmin.from("free_item_comments").update({ status: "hidden" }).eq("id", report.targetId);
    else if (report.hide === "shotComment") await supabaseAdmin.from("shot_comments").update({ status: "hidden" }).eq("id", report.targetId);
    // A comment on a prayer has no hidden state: it is taken down, and its words stay in the report.
    else if (report.hide === "prayerComment") await supabaseAdmin.from("post_comments").delete().eq("id", report.targetId).eq("post_type", "prayer");
    else if (report.hide === "heartNote") await supabaseAdmin.from("agreement_reviews").update({ status: "hidden" }).eq("id", report.targetId);
    else if (report.hide === "shot") await supabaseAdmin.from("neighborhood_videos").update({ status: "hidden" }).eq("id", report.targetId);
    else await supabaseAdmin.from("prayers").update({ status: "hidden" }).eq("id", report.targetId);
  }
  return trackingCode;
}
