import assert from "node:assert/strict";
import { test } from "node:test";

import { managesMembers, prayerActionFits, staffRole } from "./app-church-board";

test("the church itself runs its board", () => {
  assert.equal(staffRole("owner", "owner", null), "owner");
});

test("an accepted member made moderator helps run the board", () => {
  assert.equal(staffRole("owner", "mod", { role: "moderator", status: "approved" }), "moderator");
});

test("a moderator role means nothing until the church accepts the member", () => {
  assert.equal(staffRole("owner", "mod", { role: "moderator", status: "pending" }), null);
});

test("ordinary members and visitors do not run the board", () => {
  assert.equal(staffRole("owner", "member", { role: "member", status: "approved" }), null);
  assert.equal(staffRole("owner", "stranger", null), null);
  assert.equal(staffRole("owner", null, null), null);
});

test("only the church chooses moderators and removes members", () => {
  assert.equal(managesMembers("owner"), true);
  assert.equal(managesMembers("moderator"), false);
  assert.equal(managesMembers(null), false);
});

test("only a waiting prayer is approved or declined; only a posted one is hidden", () => {
  assert.equal(prayerActionFits("pending", "approve"), true);
  assert.equal(prayerActionFits("active", "approve"), false);
  assert.equal(prayerActionFits("active", "decline"), false);
  assert.equal(prayerActionFits("active", "hide"), true);
  assert.equal(prayerActionFits("pending", "hide"), false);
  assert.equal(prayerActionFits("active", "remove"), true);
});
