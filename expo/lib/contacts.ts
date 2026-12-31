import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Linking, Share } from "react-native";

import { listContacts, type ListContactsOutput } from "@/lib/api.gen";
import { contactCard, inviteText, textLink } from "@/lib/contact-share";
import { useSession } from "@/lib/supabase-auth";

export type ContactBook = ListContactsOutput;
export type Contact = ContactBook["contacts"][number];

export const contactLimits = { name: 80, profession: 80, phone: 30, email: 120, notes: 2000, gifts: 12 } as const;

// The list last read, so a contact's page opens at once; kept for one member only.
let kept: { who: string; book: ContactBook } | undefined;

const byName = (a: Contact, b: Contact) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

/** Shows a saved or changed contact before the list is read again. */
export function keepContact(contact: Contact) {
  if (!kept) return;
  const rest = kept.book.contacts.filter((row) => row.id !== contact.id);
  kept = { ...kept, book: { ...kept.book, contacts: [...rest, contact].sort(byName) } };
}

export function dropContact(id: string) {
  if (!kept) return;
  kept = { ...kept, book: { ...kept.book, contacts: kept.book.contacts.filter((row) => row.id !== id) } };
}

/** The member's contact list, read each time its page comes into view. */
export function useContacts() {
  const { session, loading } = useSession();
  const who = session?.user.id ?? "";
  const [state, setState] = useState(kept);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (loading || !who) return;
    const ticket = ++latest.current;
    try {
      const book = await listContacts();
      if (ticket !== latest.current) return;
      kept = { who, book };
      setState(kept);
      setFailed(false);
    } catch {
      if (ticket === latest.current) setFailed(true);
    }
  }, [loading, who]);

  useFocusEffect(
    useCallback(() => {
      if (kept && kept.who === who) setState(kept);
      void reload();
    }, [reload, who]),
  );

  const book = state && state.who === who ? state.book : undefined;
  return { book, failed: failed && !book, reload };
}

/**
 * Opens the phone's Messages with the invitation and link already typed, for the member to send.
 * Where there is no Messages app, the share sheet takes the same words. False when neither opened.
 */
export async function textInvite(contact: Pick<Contact, "name" | "phone">, url: string): Promise<boolean> {
  const words = inviteText(contact.name, url);
  try {
    await Linking.openURL(textLink(contact.phone, words));
    return true;
  } catch {
    try {
      await Share.share({ message: words });
      return true;
    } catch {
      return false;
    }
  }
}

/** Hands a contact's name, profession, gifts and number to the share sheet. Notes stay private. */
export async function shareContact(contact: Contact): Promise<boolean> {
  try {
    await Share.share({ message: contactCard(contact) });
    return true;
  } catch {
    return false;
  }
}
