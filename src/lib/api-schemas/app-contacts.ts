import { z } from "zod/v4";

import { BIBLICAL_GIFTS } from "@/data/shape";

import { FREE_LIMITS } from "./app-church";

/** A member's own contact list: who they know, what each person does and how God uses them. */
export const CONTACT_LIMITS = {
  name: { min: 1, max: 80 },
  profession: 80,
  phone: 30,
  email: 120,
  notes: 2000,
  /** Gifts on one contact. */
  gifts: 12,
  /** Contacts one member can keep. */
  list: 500,
} as const;

/** The gifts a contact can be tagged with: the website's own list, so both name them alike. */
export const CONTACT_GIFTS: readonly string[] = BIBLICAL_GIFTS;

/** Only gifts from the website's list are kept, each once, up to the limit. */
export function knownGifts(gifts: unknown): string[] {
  if (!Array.isArray(gifts)) return [];
  const kept = CONTACT_GIFTS.filter((gift) => gifts.includes(gift));
  return kept.slice(0, CONTACT_LIMITS.gifts);
}

/** The photo as base64, already shrunk by the phone. */
const photo = z.string().max(Math.ceil(FREE_LIMITS.photoBytes / 3) * 4);
const name = z.string().trim().min(CONTACT_LIMITS.name.min).max(CONTACT_LIMITS.name.max);
const profession = z.string().trim().max(CONTACT_LIMITS.profession);
const gifts = z.array(z.string().max(60)).max(60);
const phone = z.string().trim().max(CONTACT_LIMITS.phone);
const email = z.string().trim().max(CONTACT_LIMITS.email);
const notes = z.string().trim().max(CONTACT_LIMITS.notes);

export const Contact = z.object({
  id: z.uuid(),
  name: z.string(),
  profession: z.string(),
  gifts: z.array(z.string()),
  phone: z.string(),
  email: z.string(),
  notes: z.string(),
  /** A short-lived address of the contact's photo, when it has one. */
  photoUrl: z.string().nullable(),
});

export const NewContact = z.object({
  name,
  profession: profession.default(""),
  gifts: gifts.default([]),
  phone: phone.default(""),
  email: email.default(""),
  notes: notes.default(""),
  photo: photo.optional(),
});

/** Only the fields that are sent change. */
export const ContactChange = z.object({
  id: z.uuid(),
  name: name.optional(),
  profession: profession.optional(),
  gifts: gifts.optional(),
  phone: phone.optional(),
  email: email.optional(),
  notes: notes.optional(),
  photo: photo.optional(),
  /** Takes the photo off; ignored when a new photo is sent. */
  removePhoto: z.boolean().optional(),
});
