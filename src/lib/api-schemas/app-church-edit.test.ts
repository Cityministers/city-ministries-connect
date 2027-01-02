import assert from "node:assert/strict";
import { test } from "node:test";

import { churchMediaRoom, ownChurchFile, withoutChurchMedia } from "./app-church-edit";

const photo = (n: number) => ({ path: `owner/p${n}.jpg`, kind: "image" as const });
const video = (n: number) => ({ path: `owner/v${n}.mp4`, kind: "video" as const });

test("a church page holds eight photos and videos, two of them videos at most", () => {
  assert.equal(churchMediaRoom([], "image"), true);
  assert.equal(churchMediaRoom([video(1)], "video"), true);
  assert.equal(churchMediaRoom([video(1), video(2)], "video"), false);
  assert.equal(churchMediaRoom([video(1), video(2)], "image"), true);
  assert.equal(churchMediaRoom([1, 2, 3, 4, 5, 6, 7, 8].map(photo), "image"), false);
});

test("only a file in the church owner's own folder is ever deleted", () => {
  assert.equal(ownChurchFile("owner/church-1.jpg", "owner"), true);
  assert.equal(ownChurchFile("someone/church-1.jpg", "owner"), false);
  assert.equal(ownChurchFile("owner/../someone/x.jpg", "owner"), false);
});

test("removing the main photo clears it, and removing another leaves it", () => {
  assert.deepEqual(withoutChurchMedia([photo(1)], "owner/p1.jpg", "owner/p1.jpg"), { gallery: [], avatar: null });
  assert.deepEqual(withoutChurchMedia([photo(1), photo(2)], "owner/p1.jpg", "owner/p2.jpg"), {
    gallery: [photo(1)],
    avatar: "owner/p1.jpg",
  });
});
