import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { audiencePlan, prayerAnonymous } from "./app-audience";

describe("who a new post is for", () => {
  test("a post with no choice is public, as before", () => {
    assert.deepEqual(audiencePlan(undefined, null), { audience: "public", churchId: null });
    assert.deepEqual(audiencePlan("public", "c1"), { audience: "public", churchId: null });
  });
  test("a church-only post goes to the member's Home Church", () => {
    assert.deepEqual(audiencePlan("church", "c1"), { audience: "church", churchId: "c1" });
  });
  test("a church-only post without a Home Church is refused", () => {
    assert.equal(audiencePlan("church", null), null);
  });
  test("a profile-only post names no church", () => {
    assert.deepEqual(audiencePlan("profile", "c1"), { audience: "profile", churchId: null });
  });
  test("a profile-only prayer is never anonymous", () => {
    assert.equal(prayerAnonymous("profile", true), false);
    assert.equal(prayerAnonymous("public", true), true);
  });
});
