import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";

import { ANONYMOUS_GIVER, dealFor, mayLeaveHearts, type Deal, type HeartSummary } from "./api-schemas/app-agreements";
import { ConversationError } from "./conversations.server";

type Db = SupabaseClient<Database>;

/**
 * What a conversation is about when it can end in an agreement: a free item or a ministry, who
 * posted it and who the other person is. Read as the caller, so only their own conversations.
 */
export async function dealSubject(supabase: Db, userId: string, conversationId: string) {
  const { data: convo } = await supabase
    .from("conversations")
    .select("id, post_type, post_id, free_item_id, event_id, shot_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (!convo) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: people } = await supabaseAdmin
    .from("conversation_participants")
    .select("user_id")
    .eq("conversation_id", conversationId);
  const ids = (people ?? []).map((p) => p.user_id);
  if (!ids.includes(userId)) return null;
  const otherId = ids.find((id) => id !== userId) ?? null;

  if (convo.free_item_id) {
    const { data: item } = await supabaseAdmin
      .from("church_free_items")
      .select("id, owner_id, title, status, anonymous")
      .eq("id", convo.free_item_id)
      .maybeSingle();
    if (!item) return { convo, otherId, subject: "", deal: null };
    return {
      convo,
      otherId,
      subject: item.title,
      deal: {
        kind: "free" as const,
        posterId: item.owner_id,
        itemId: item.id,
        ministryId: null,
        closed: item.status !== "active",
        anonymous: item.anonymous,
      },
    };
  }
  if (convo.post_type === "ministry" && convo.post_id) {
    const { data: post } = await supabaseAdmin
      .from("user_ministries")
      .select("id, owner_id, short_title, status")
      .eq("id", convo.post_id)
      .maybeSingle();
    if (!post) return { convo, otherId, subject: "", deal: null };
    return {
      convo,
      otherId,
      subject: post.short_title,
      deal: {
        kind: "service" as const,
        posterId: post.owner_id,
        itemId: null,
        ministryId: post.id,
        closed: post.status !== "active",
        anonymous: false,
      },
    };
  }
  return { convo, otherId, subject: null, deal: null };
}

/** Where the agreement in one conversation stands for the caller; null when it is not about a free item or a ministry. */
export async function dealIn(supabase: Db, userId: string, conversationId: string): Promise<Deal | null> {
  const found = await dealSubject(supabase, userId, conversationId);
  if (!found?.deal) return null;
  // Read as the caller: the database returns an agreement only to its two people.
  const { data: agreement } = await supabase
    .from("agreements")
    .select("id, poster_id, receiver_id")
    .eq("conversation_id", conversationId)
    .maybeSingle();
  let reviewed = false;
  if (agreement) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: review } = await supabaseAdmin
      .from("agreement_reviews")
      .select("id")
      .eq("agreement_id", agreement.id)
      .maybeSingle();
    reviewed = Boolean(review);
  }
  return dealFor({
    kind: found.deal.kind,
    me: userId,
    posterId: found.deal.posterId,
    agreement,
    reviewed,
    closed: found.deal.closed,
  });
}

/**
 * The poster agrees to give their free item to, or to serve, the other person in this
 * conversation. From then on that one person, and nobody else, may leave hearts for it.
 */
export async function agreeIn(supabase: Db, userId: string, conversationId: string): Promise<void> {
  const found = await dealSubject(supabase, userId, conversationId);
  if (!found) throw new ConversationError(404, "That conversation is no longer available.");
  const deal = found.deal;
  if (!deal || !found.otherId) throw new ConversationError(400, "There is nothing to agree to in this conversation.");
  if (deal.posterId !== userId) throw new ConversationError(403, "Only the person who posted this can agree.");
  if (deal.closed)
    throw new ConversationError(400, deal.kind === "free" ? "This item has already gone." : "This ministry is no longer listed.");
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, found.otherId)) throw new ConversationError(403, "You can't agree with this member.");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("agreements").insert({
    poster_id: userId,
    receiver_id: found.otherId,
    conversation_id: conversationId,
    free_item_id: deal.itemId,
    ministry_id: deal.ministryId,
  });
  if (error?.code === "23505")
    throw new ConversationError(400, deal.kind === "free" ? "This item has already gone to someone." : "You already agreed with this person.");
  if (error) throw new Error(error.message);

  // A free item goes to one person: once agreed, it leaves the board.
  if (deal.itemId) {
    await supabaseAdmin
      .from("church_free_items")
      .update({ status: "taken", updated_at: new Date().toISOString() })
      .eq("id", deal.itemId)
      .eq("owner_id", userId)
      .eq("status", "active");
  }
  const { notifyUser, displayNameOf } = await import("./social.server");
  const name = deal.anonymous ? ANONYMOUS_GIVER : await displayNameOf(userId);
  await notifyUser({
    userId: found.otherId,
    actorId: userId,
    kind: "message",
    title: deal.kind === "free" ? `${name} agreed to give you "${found.subject}"` : `${name} agreed to serve you`,
    body: "Once it is done, you can leave hearts for them. Only you can.",
    link: `/messages/${conversationId}`,
  });
}

/** The person who received leaves hearts, once. Nobody else's hearts are ever stored. */
export async function leaveHearts(
  supabase: Db,
  userId: string,
  conversationId: string,
  hearts: number,
  note: string,
): Promise<void> {
  const { data: agreement } = await supabase
    .from("agreements")
    .select("id, poster_id, receiver_id")
    .eq("conversation_id", conversationId)
    .maybeSingle();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: earlier } = agreement
    ? await supabaseAdmin.from("agreement_reviews").select("id").eq("agreement_id", agreement.id).maybeSingle()
    : { data: null };
  if (!agreement || !mayLeaveHearts(agreement, userId, Boolean(earlier)))
    throw new ConversationError(
      403,
      earlier ? "You already left hearts for this." : "Only the person who received this can leave hearts.",
    );
  const { blockedBetween } = await import("./blocks.server");
  if (await blockedBetween(userId, agreement.poster_id))
    throw new ConversationError(403, "You can't leave hearts for this member.");
  const { error } = await supabaseAdmin.from("agreement_reviews").insert({
    agreement_id: agreement.id,
    reviewer_id: userId,
    reviewee_id: agreement.poster_id,
    hearts,
    note,
  });
  if (error?.code === "23505") throw new ConversationError(403, "You already left hearts for this.");
  if (error) throw new Error(error.message);
  const { notifyUser, displayNameOf } = await import("./social.server");
  await notifyUser({
    userId: agreement.poster_id,
    actorId: userId,
    kind: "message",
    title: `${await displayNameOf(userId)} left you ${hearts} ${hearts === 1 ? "heart" : "hearts"}`,
    body: note.slice(0, 140),
    link: `/messages/${conversationId}`,
  });
}

/** A member's hearts: the average and count for everyone, the notes for signed-in members. */
export async function heartsOf(
  supabase: Db,
  userId: string | null,
  memberId: string,
): Promise<z.infer<typeof HeartSummary>> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: totals, error } = await supabaseAdmin.rpc("heart_summary", { ids: [memberId] });
  if (error) throw error;
  const total = totals[0];
  if (!total) return { hearts: null, reviews: 0, notes: [] };
  if (!userId) return { hearts: Number(total.hearts), reviews: total.reviews, notes: [] };
  const { blockedBy } = await import("./blocks.server");
  const blocked = await blockedBy(supabase, userId);
  let query = supabase
    .from("agreement_reviews")
    .select("id, reviewer_id, hearts, note, created_at")
    .eq("reviewee_id", memberId)
    .eq("status", "active");
  if (blocked.length > 0) query = query.not("reviewer_id", "in", `(${blocked.join(",")})`);
  const { data: rows } = await query.order("created_at", { ascending: false }).order("id").limit(30);
  const writers = [...new Set((rows ?? []).map((r) => r.reviewer_id))];
  const { data: profiles } = writers.length
    ? await supabase.from("profiles").select("id, display_name").in("id", writers)
    : { data: [] };
  const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
  return {
    hearts: Number(total.hearts),
    reviews: total.reviews,
    notes: (rows ?? []).map((r) => ({
      id: r.id,
      hearts: r.hearts,
      note: r.note,
      author: nameById.get(r.reviewer_id)?.trim() || "A neighbor",
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}
