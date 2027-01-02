import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { friendMove, friendState, isUnread, NewContact } from "./app-people";
import { opensFor } from "./app-notifications";

describe("friend requests", () => {
  test("a tie reads differently to the member who asked and the member who was asked", () => {
    const row = { requester_id: "a", status: "pending" };
    assert.equal(friendState(row, "a"), "requested");
    assert.equal(friendState(row, "b"), "incoming");
    assert.equal(friendState({ requester_id: "a", status: "accepted" }, "b"), "friends");
    assert.equal(friendState(null, "a"), "none");
  });

  test("only the member who was asked can accept", () => {
    assert.equal(friendMove("none", true), "ask");
    assert.equal(friendMove("incoming", true), "accept");
    assert.equal(friendMove("requested", true), "nothing");
    assert.equal(friendMove("friends", true), "nothing");
  });

  test("saying no cancels, declines or unfriends", () => {
    assert.equal(friendMove("requested", false), "end");
    assert.equal(friendMove("incoming", false), "end");
    assert.equal(friendMove("friends", false), "end");
    assert.equal(friendMove("none", false), "nothing");
  });
});

describe("messages", () => {
  test("a message is 1 to 1000 characters", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    assert.equal(NewContact.safeParse({ id, body: "   " }).success, false);
    assert.equal(NewContact.safeParse({ id, body: "Hello" }).success, true);
    assert.equal(NewContact.safeParse({ id, body: "x".repeat(1001) }).success, false);
  });

  test("only a newer message from the other person is unread", () => {
    const last = { sender_id: "them", created_at: "2026-12-30T10:00:00Z" };
    assert.equal(isUnread(last, "me", null), true);
    assert.equal(isUnread(last, "me", "2026-12-30T09:00:00Z"), true);
    assert.equal(isUnread(last, "me", "2026-12-30T11:00:00Z"), false);
    assert.equal(isUnread({ ...last, sender_id: "me" }, "me", null), false);
    assert.equal(isUnread(undefined, "me", null), false);
  });

  test("message and friend notices open their app pages", () => {
    assert.equal(
      opensFor("/messages/11111111-1111-4111-8111-111111111111"),
      "messages/11111111-1111-4111-8111-111111111111",
    );
    assert.equal(opensFor("/messages/not-an-id"), "");
    assert.equal(opensFor("/profile?friends=1"), "friends");
    assert.equal(opensFor("/profile"), "");
  });
});

describe("photos and videos in messages", () => {
  test("a message needs words or one attachment, never a photo and a video together", async () => {
    const { replyProblem } = await import("./app-people");
    assert.notEqual(replyProblem({ body: "  " }), "");
    assert.equal(replyProblem({ body: "Hello" }), "");
    assert.equal(replyProblem({ body: "", photo: "abc" }), "");
    assert.equal(replyProblem({ body: "", video: { uploadId: "x" } }), "");
    assert.notEqual(replyProblem({ body: "Both", photo: "abc", video: { uploadId: "x" } }), "");
  });

  test("an attachment sent without words is named in plain words, and the member's own words are kept", async () => {
    const { onlyNamesMedia, replyWords } = await import("./app-people");
    assert.equal(replyWords("", "photo"), "Sent a photo");
    assert.equal(replyWords(" ", "video"), "Sent a video");
    assert.equal(replyWords("Here is the couch", "photo"), "Here is the couch");
    assert.equal(onlyNamesMedia("Sent a photo", false), true);
    assert.equal(onlyNamesMedia("Here is the couch", false), false);
  });

  test("an attachment is only ever read from its own conversation's folder", async () => {
    const { ownMessageMedia } = await import("./app-people");
    assert.equal(ownMessageMedia("c1/a.jpg", "c1"), true);
    assert.equal(ownMessageMedia("c2/a.jpg", "c1"), false);
    assert.equal(ownMessageMedia("c1/../c2/a.jpg", "c1"), false);
  });
});
