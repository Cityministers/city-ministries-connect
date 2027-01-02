import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { dealFor, mayLeaveHearts, NewHearts } from "./app-agreements";

const agreement = { poster_id: "giver", receiver_id: "receiver" };

describe("hearts", () => {
  test("only the person who received may leave hearts", () => {
    assert.equal(mayLeaveHearts(agreement, "receiver", false), true);
    assert.equal(mayLeaveHearts(agreement, "giver", false), false);
    assert.equal(mayLeaveHearts(agreement, "someone-else", false), false);
  });
  test("nobody may leave hearts before the poster agrees", () => {
    assert.equal(mayLeaveHearts(null, "receiver", false), false);
  });
  test("one review per agreement", () => {
    assert.equal(mayLeaveHearts(agreement, "receiver", true), false);
  });
  test("hearts run from 1 to 5", () => {
    const id = "6f1b1c1e-8a0b-4a53-9a59-0d1f6f1b2c3d";
    assert.equal(NewHearts.safeParse({ conversationId: id, hearts: 0 }).success, false);
    assert.equal(NewHearts.safeParse({ conversationId: id, hearts: 6 }).success, false);
    assert.equal(NewHearts.safeParse({ conversationId: id, hearts: 5 }).success, true);
  });
});

describe("agree", () => {
  const base = { kind: "free" as const, posterId: "giver", reviewed: false, closed: false };
  test("only the poster can agree", () => {
    assert.equal(dealFor({ ...base, me: "giver", agreement: null }).canAgree, true);
    assert.equal(dealFor({ ...base, me: "receiver", agreement: null }).canAgree, false);
  });
  test("a free item already given cannot be agreed again", () => {
    assert.equal(dealFor({ ...base, me: "giver", agreement: null, closed: true }).canAgree, false);
    assert.equal(dealFor({ ...base, me: "giver", agreement }).canAgree, false);
  });
  test("after agreeing, the receiver is asked for hearts", () => {
    assert.equal(dealFor({ ...base, me: "receiver", agreement }).canReview, true);
    assert.equal(dealFor({ ...base, me: "receiver", agreement, reviewed: true }).canReview, false);
  });
});
