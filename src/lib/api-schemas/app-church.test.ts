import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { freeStartsAs, giverShown, mediaPaths, membershipOf, NewFreeItem, ownPhoto, photoType, sectionVisible } from "./app-church";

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

describe("photos on free items", () => {
  test("only real pictures are accepted", () => {
    assert.equal(photoType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
    assert.equal(photoType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
    assert.equal(photoType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
    assert.equal(photoType(new Uint8Array([])), null);
  });
  test("an item shows a photo only from its giver's own folder", () => {
    assert.equal(ownPhoto("giver-1/a.jpg", "giver-1"), "giver-1/a.jpg");
    assert.equal(ownPhoto("someone-else/a.jpg", "giver-1"), null);
    assert.equal(ownPhoto("giver-1/../someone-else/a.jpg", "giver-1"), null);
    assert.equal(ownPhoto(null, "giver-1"), null);
  });
  test("any member can offer an item without a church", () => {
    assert.equal(NewFreeItem.safeParse({ title: "Winter coats", photo: "aGk=" }).success, true);
    assert.equal(NewFreeItem.safeParse({ title: "W", photo: "aGk=" }).success, false);
  });
  test("no photo, no post", () => {
    assert.equal(NewFreeItem.safeParse({ title: "Winter coats" }).success, false);
    assert.equal(NewFreeItem.safeParse({ title: "Winter coats", photo: "" }).success, false);
  });
  test("an item given anonymously names nobody", () => {
    assert.equal(giverShown(true, "Maria"), null);
    assert.equal(giverShown(false, "Maria"), "Maria");
  });
});

describe("giving something away on a church's Free board", () => {
  test("an item on the community board is listed at once", () => {
    assert.equal(freeStartsAs(null, "giver-1"), "active");
  });
  test("an item offered on a church's board waits for that church's approval", () => {
    assert.equal(freeStartsAs("church-owner", "giver-1"), "pending");
  });
  test("the church's own item needs nobody's approval", () => {
    assert.equal(freeStartsAs("church-owner", "church-owner"), "active");
  });
});

describe("a church's Members row", () => {
  const members = [{ id: "a" }, { id: "b" }, { id: "c" }];
  test("shows nobody to a visitor who is not signed in", async () => {
    const { shownMembers } = await import("./app-church");
    assert.deepEqual(shownMembers(null, [], members), []);
  });
  test("leaves out anyone the caller blocked", async () => {
    const { shownMembers } = await import("./app-church");
    assert.deepEqual(shownMembers("a", ["b"], members).map((m) => m.id), ["a", "c"]);
  });
});
