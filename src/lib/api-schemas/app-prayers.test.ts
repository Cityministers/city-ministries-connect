import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ANONYMOUS_PRAYER, canMessagePrayer, canPrayFor, commentAuthor, NewPrayerComment } from "./app-prayers";

describe("responding to a prayer", () => {
  test("never offers a message on a prayer posted without a name", () => {
    assert.equal(canMessagePrayer({ anonymous: true, mine: false }), false);
    assert.equal(canMessagePrayer({ anonymous: false, mine: false }), true);
  });
  test("offers neither Message nor Praying on your own prayer", () => {
    assert.equal(canMessagePrayer({ anonymous: false, mine: true }), false);
    assert.equal(canPrayFor({ mine: true }), false);
    assert.equal(canPrayFor({ mine: false }), true);
  });
  test("keeps the poster of a nameless prayer nameless in the comments", () => {
    const prayer = { anonymous: true, ownerId: "a" };
    assert.equal(commentAuthor(prayer, "a", "Ruth"), ANONYMOUS_PRAYER);
    assert.equal(commentAuthor(prayer, "b", "Ruth"), "Ruth");
    assert.equal(commentAuthor({ anonymous: false, ownerId: "a" }, "a", " "), "A neighbor");
  });
  test("refuses an empty comment and one over 500 letters", () => {
    const id = "3f0e8b3a-6f0e-4c56-9a57-0d8e3c1a2b4c";
    assert.equal(NewPrayerComment.safeParse({ id, body: "   " }).success, false);
    assert.equal(NewPrayerComment.safeParse({ id, body: "x".repeat(501) }).success, false);
    assert.equal(NewPrayerComment.safeParse({ id, body: "Praying with you" }).success, true);
  });
});
