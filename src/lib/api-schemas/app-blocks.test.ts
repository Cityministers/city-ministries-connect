import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { blockedName, exceptOwners } from "./app-blocks";

const a = "11111111-1111-4111-8111-111111111111";
const b = "22222222-2222-4222-8222-222222222222";

describe("blocking a member", () => {
  test("a blocked member's posts are left out of every list", () => {
    assert.equal(exceptOwners([a, b]), `(${a},${b})`);
    assert.equal(exceptOwners([a, a]), `(${a})`);
  });
  test("with nobody blocked the list is read unchanged", () => {
    assert.equal(exceptOwners([]), null);
    assert.equal(exceptOwners(["not-an-id), or(1"]), null);
  });
  test("blocking the author of an anonymous prayer never reveals their name", () => {
    assert.equal(blockedName(true, "Ruth Alvarez"), "A member who posted anonymously");
    assert.equal(blockedName(false, "Ruth Alvarez"), "Ruth Alvarez");
    assert.equal(blockedName(false, null), "A member");
  });
});
