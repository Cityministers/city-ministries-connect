import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CONTACT_LIMITS, ContactChange, knownGifts, NewContact } from "./app-contacts";

describe("a member's contact list", () => {
  test("a contact needs a name; profession, gifts and notes are optional", () => {
    assert.equal(NewContact.safeParse({ name: "  " }).success, false);
    assert.deepEqual(NewContact.parse({ name: " Ruth Alvarez " }), {
      name: "Ruth Alvarez",
      profession: "",
      gifts: [],
      phone: "",
      email: "",
      notes: "",
    });
  });
  test("notes hold up to 2000 characters", () => {
    assert.equal(NewContact.safeParse({ name: "Ruth", notes: "a".repeat(2000) }).success, true);
    assert.equal(NewContact.safeParse({ name: "Ruth", notes: "a".repeat(2001) }).success, false);
  });
  test("only gifts from the website's list are kept, each once", () => {
    assert.deepEqual(knownGifts(["Teaching", "Plumbing", "Teaching", "Mercy"]), ["Mercy", "Teaching"]);
    assert.deepEqual(knownGifts("Teaching"), []);
    assert.equal(knownGifts(Array.from({ length: 40 }, () => "Mercy")).length <= CONTACT_LIMITS.gifts, true);
  });
  test("a change touches only what is sent", () => {
    const change = ContactChange.parse({ id: "6f1c1a52-4c1b-4c8e-9a56-0d5a5a2f7b11", notes: " Call after 5 " });
    assert.equal(change.notes, "Call after 5");
    assert.equal("name" in change, false);
  });
});
