import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mediaPaths, membershipOf, sectionVisible } from "./app-church";

describe("who sees a church's Ministry Board and Free section", () => {
  test("a public section is seen by everyone, signed in or not", () => {
    for (const who of ["none", "pending", "member", "owner"] as const) assert.equal(sectionVisible(true, who), true);
  });
  test("a members-only section is seen by the church and its accepted members only", () => {
    assert.equal(sectionVisible(false, "owner"), true);
    assert.equal(sectionVisible(false, "member"), true);
    assert.equal(sectionVisible(false, "pending"), false);
    assert.equal(sectionVisible(false, "none"), false);
  });
});

describe("where someone stands with a church", () => {
  test("a visitor who is not signed in is nobody to the church", () => {
    assert.equal(membershipOf("owner-1", null, "approved"), "none");
  });
  test("the member who registered the church is its owner", () => {
    assert.equal(membershipOf("owner-1", "owner-1", null), "owner");
  });
  test("a request waits until the church says yes", () => {
    assert.equal(membershipOf("owner-1", "me", "pending"), "pending");
    assert.equal(membershipOf("owner-1", "me", "approved"), "member");
    assert.equal(membershipOf("owner-1", "me", null), "none");
  });
});

describe("the photos and videos above a church's name", () => {
  test("the gallery is shown, each upload once", () => {
    assert.deepEqual(
      mediaPaths("a.jpg", [
        { path: "a.jpg", kind: "image" },
        { path: "b.mp4", kind: "video" },
        { path: "a.jpg", kind: "image" },
      ]),
      [
        { path: "a.jpg", kind: "image" },
        { path: "b.mp4", kind: "video" },
      ],
    );
  });
  test("a church with only one photo shows that photo", () => {
    assert.deepEqual(mediaPaths("a.jpg", []), [{ path: "a.jpg", kind: "image" }]);
  });
  test("a church with no uploads shows none", () => {
    assert.deepEqual(mediaPaths(null, [{ path: 3 }, "x"]), []);
  });
});
