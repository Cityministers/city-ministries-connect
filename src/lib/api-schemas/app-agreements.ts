import { z } from "zod/v4";

/** What the hearts are left for: a free item given, or a service (a ministry) agreed. */
export const DealKind = z.enum(["free", "service"]);

/**
 * Where a conversation about a free item or a ministry stands. Only the poster can agree, and
 * only the person they agreed with can leave hearts, once.
 */
export const Deal = z.object({
  kind: DealKind,
  /** The caller posted it and has not agreed with this person yet. */
  canAgree: z.boolean(),
  agreed: z.boolean(),
  /** The caller is the one person who may leave hearts, and has not yet. */
  canReview: z.boolean(),
  reviewed: z.boolean(),
});
export type Deal = z.infer<typeof Deal>;

export const HEART_LIMITS = { note: 300 } as const;
export const NewAgreement = z.object({ conversationId: z.uuid() });
export const NewHearts = z.object({
  conversationId: z.uuid(),
  hearts: z.number().int().min(1).max(5),
  note: z.string().trim().max(HEART_LIMITS.note).default(""),
});

export const HeartNote = z.object({
  id: z.uuid(),
  hearts: z.number(),
  note: z.string(),
  author: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
});
export const HeartSummary = z.object({
  /** The average, one decimal; null when nobody has left hearts yet. */
  hearts: z.number().nullable(),
  reviews: z.number(),
  notes: z.array(HeartNote),
});

type Agreement = { poster_id: string; receiver_id: string } | null | undefined;

/** The one rule of hearts: only the person the poster agreed with may leave them, and only once. */
export function mayLeaveHearts(agreement: Agreement, me: string, alreadyReviewed: boolean): boolean {
  return Boolean(agreement) && agreement!.receiver_id === me && agreement!.poster_id !== me && !alreadyReviewed;
}

/** How a conversation's agreement reads to one of its two members. */
export function dealFor(input: {
  kind: z.infer<typeof DealKind>;
  me: string;
  posterId: string;
  agreement: Agreement;
  reviewed: boolean;
  /** The free item already went to someone, or is no longer listed. */
  closed: boolean;
}): Deal {
  const agreed = Boolean(input.agreement);
  return {
    kind: input.kind,
    canAgree: input.me === input.posterId && !agreed && !input.closed,
    agreed,
    canReview: mayLeaveHearts(input.agreement, input.me, input.reviewed),
    reviewed: agreed && input.reviewed,
  };
}

/** What the poster reads before agreeing, so they know who will be able to review them. */
export function agreeNotice(name: string): string {
  return `Only ${name} will be able to leave hearts and a review on your profile for this. No one else can.`;
}

export const ANONYMOUS_GIVER = "Anonymous giver";
