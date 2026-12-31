import { expect, test } from "bun:test";

import { contactCard, inviteText, matches, textLink } from "./contact-share";

const ruth = {
  name: "Ruth Alvarez",
  profession: "Nurse",
  gifts: ["Mercy", "Healing"],
  phone: "(503) 555-0101",
  email: "",
  notes: "Met at the food pantry",
};

test("a text opens to the contact with the link already typed in", () => {
  expect(textLink(ruth.phone, "Join me: https://cityministers.com")).toBe(
    "sms:5035550101?&body=Join%20me%3A%20https%3A%2F%2Fcityministers.com",
  );
  expect(textLink("+44 20 7946 0000", "Hi")).toBe("sms:+442079460000?&body=Hi");
});

test("with no number the message still opens with the link, for the member to pick who gets it", () => {
  expect(textLink("", "Hi")).toBe("sms:?&body=Hi");
});

test("the invitation greets the contact by first name and carries the link", () => {
  expect(inviteText(ruth.name, "https://cityministers.com")).toBe(
    "Hi Ruth, I'm on City Ministers, where neighbors serve each other with their gifts. Join me: https://cityministers.com",
  );
});

test("a shared contact lists profession and gifts but never the private notes", () => {
  const card = contactCard(ruth);
  expect(card).toBe("Ruth Alvarez\nNurse\nGifts: Mercy, Healing\n(503) 555-0101");
  expect(card.includes("pantry")).toBe(false);
});

test("search finds a contact by name, profession, gift or note", () => {
  for (const typed of ["ruth", "nurse", "mercy", "pantry", "ruth nurse", ""]) {
    expect(matches(ruth, typed)).toBe(true);
  }
  expect(matches(ruth, "plumber")).toBe(false);
});
