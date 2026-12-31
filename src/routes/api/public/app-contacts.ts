import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import {
  Contact,
  CONTACT_GIFTS,
  CONTACT_LIMITS,
  ContactChange,
  knownGifts,
  NewContact,
} from "@/lib/api-schemas/app-contacts";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

const COLUMNS = "id, name, profession, gifts, phone, email, notes, photo_path";
type Row = {
  id: string;
  name: string;
  profession: string;
  gifts: unknown;
  phone: string;
  email: string;
  notes: string;
  photo_path: string | null;
};

const toContact = (row: Row, photoUrl: string | null) => ({
  id: row.id,
  name: row.name,
  profession: row.profession,
  gifts: knownGifts(row.gifts),
  phone: row.phone,
  email: row.email,
  notes: row.notes,
  photoUrl,
});

async function withPhoto(userId: string, row: Row) {
  const { signContactPhotos } = await import("@/lib/contacts.server");
  return toContact(row, (await signContactPhotos(userId, [row])).get(row.id) ?? null);
}

const BAD_PHOTO = "That photo could not be used. Choose a different one.";

export const Route = createFileRoute("/api/public/app-contacts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listContacts",
        summary: "The member's own contact list by name, with the gifts a contact can be tagged with and the link to send in an invitation.",
        output: z.object({
          contacts: z.array(Contact),
          giftChoices: z.array(z.string()),
          /** The website's address, for the text message that invites a contact. */
          inviteUrl: z.string(),
          limit: z.number(),
        }),
        handler: async ({ supabase, userId, request }) => {
          // Row-level security returns only the caller's own contacts.
          const { data, error } = await supabase
            .from("contacts")
            .select(COLUMNS)
            .order("name", { ascending: true })
            .order("id", { ascending: true })
            .limit(CONTACT_LIMITS.list);
          if (error) throw error;
          const { signContactPhotos } = await import("@/lib/contacts.server");
          const photos = await signContactPhotos(userId, data);
          const site = (process.env["LOVABLE_SITE_URL"] || new URL(request.url).origin).replace(/\/$/, "");
          return {
            contacts: data.map((row) => toContact(row, photos.get(row.id) ?? null)),
            giftChoices: [...CONTACT_GIFTS],
            inviteUrl: site,
            limit: CONTACT_LIMITS.list,
          };
        },
      }),
      apiPost({
        name: "addContact",
        summary: "A member saves someone to their own contact list.",
        input: NewContact,
        output: Contact,
        handler: async ({ input, supabase, userId }) => {
          const { count, error: countError } = await supabase
            .from("contacts")
            .select("id", { count: "exact", head: true });
          if (countError) throw countError;
          if ((count ?? 0) >= CONTACT_LIMITS.list) {
            throw apiError(409, `A contact list holds up to ${CONTACT_LIMITS.list} people.`);
          }
          const { storeContactPhoto, removeContactPhoto } = await import("@/lib/contacts.server");
          let photoPath: string | null = null;
          if (input.photo) {
            photoPath = await storeContactPhoto(userId, input.photo);
            if (!photoPath) throw apiError(400, BAD_PHOTO);
          }
          const { data, error } = await supabase
            .from("contacts")
            .insert({
              owner_id: userId,
              name: input.name,
              profession: input.profession,
              gifts: knownGifts(input.gifts),
              phone: input.phone,
              email: input.email,
              notes: input.notes,
              photo_path: photoPath,
            })
            .select(COLUMNS)
            .single();
          if (error) {
            await removeContactPhoto(userId, photoPath);
            throw error;
          }
          return withPhoto(userId, data);
        },
      }),
      apiPatch({
        name: "updateContact",
        summary: "A member changes one of their own contacts; only the fields sent change.",
        input: ContactChange,
        output: Contact,
        handler: async ({ input, supabase, userId }) => {
          const { data: before, error: readError } = await supabase
            .from("contacts")
            .select("photo_path")
            .eq("id", input.id)
            .maybeSingle();
          if (readError) throw readError;
          if (!before) throw apiError(404, "This contact is no longer in your list.");

          const { storeContactPhoto, removeContactPhoto } = await import("@/lib/contacts.server");
          let photoPath: string | null | undefined;
          if (input.photo) {
            photoPath = await storeContactPhoto(userId, input.photo);
            if (!photoPath) throw apiError(400, BAD_PHOTO);
          } else if (input.removePhoto) {
            photoPath = null;
          }
          const change = {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.profession !== undefined ? { profession: input.profession } : {}),
            ...(input.gifts !== undefined ? { gifts: knownGifts(input.gifts) } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.notes !== undefined ? { notes: input.notes } : {}),
            ...(photoPath !== undefined ? { photo_path: photoPath } : {}),
            updated_at: new Date().toISOString(),
          };
          const { data, error } = await supabase
            .from("contacts")
            .update(change)
            .eq("id", input.id)
            .select(COLUMNS)
            .maybeSingle();
          if (error || !data) {
            if (photoPath) await removeContactPhoto(userId, photoPath);
            if (error) throw error;
            throw apiError(404, "This contact is no longer in your list.");
          }
          if (photoPath !== undefined && before.photo_path !== photoPath) {
            await removeContactPhoto(userId, before.photo_path);
          }
          return withPhoto(userId, data);
        },
      }),
      apiDelete({
        name: "removeContact",
        summary: "A member takes someone off their own contact list.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("contacts")
            .delete()
            .eq("id", input.id)
            .select("photo_path")
            .maybeSingle();
          if (error) throw error;
          if (data?.photo_path) {
            const { removeContactPhoto } = await import("@/lib/contacts.server");
            await removeContactPhoto(userId, data.photo_path);
          }
          return { ok: true as const };
        },
      }),
    ),
  },
});
