/** The words and links the contact list hands to the phone's Messages app. No message is sent from here. */

/** The number as the Messages app takes it: digits, with a leading plus kept. */
export function dialable(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return phone.trim().startsWith("+") && digits ? `+${digits}` : digits;
}

/** Opens a new text message with the words already typed; with no number, the member picks who gets it. */
export function textLink(phone: string, body: string): string {
  return `sms:${dialable(phone)}?&body=${encodeURIComponent(body)}`;
}

/** The invitation typed into the message for the member to send or change. */
export function inviteText(name: string, url: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return `${first ? `Hi ${first}, ` : ""}I'm on City Ministers, where neighbors serve each other with their gifts. Join me: ${url}`;
}

/** A contact as plain words to pass on to someone else. Private notes are never included. */
export function contactCard(contact: {
  name: string;
  profession: string;
  gifts: string[];
  phone: string;
  email: string;
}): string {
  return [
    contact.name,
    contact.profession,
    contact.gifts.length ? `Gifts: ${contact.gifts.join(", ")}` : "",
    contact.phone,
    contact.email,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Whether a contact matches what was typed: name, profession, a gift or a note. */
export function matches(
  contact: { name: string; profession: string; gifts: string[]; notes: string },
  typed: string,
): boolean {
  const words = typed.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const text = [contact.name, contact.profession, contact.notes, ...contact.gifts]
    .join(" ")
    .toLowerCase();
  return words.every((word) => text.includes(word));
}
