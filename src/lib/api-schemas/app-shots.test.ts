import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { NewShot, ownShotFile, shotHasPlace } from "./app-shots";

const base = {
  uploadId: "123e4567-e89b-42d3-a456-426614174000.mp4",
  kind: "tour" as const,
  title: "Our street",
  zip: "97201",
};

describe("shots", () => {
  test("a shot is between one and three minutes", () => {
    assert.equal(NewShot.safeParse({ ...base, seconds: 59 }).success, false);
    assert.equal(NewShot.safeParse({ ...base, seconds: 60 }).success, true);
    assert.equal(NewShot.safeParse({ ...base, seconds: 180 }).success, true);
    assert.equal(NewShot.safeParse({ ...base, seconds: 181 }).success, false);
  });
  test("an upload is named only as the server named it", () => {
    assert.equal(NewShot.safeParse({ ...base, seconds: 90, uploadId: "../x.mp4" }).success, false);
  });
  test("a shot needs a city or a postal code", () => {
    assert.equal(shotHasPlace("", "97"), false);
    assert.equal(shotHasPlace("Portland", ""), true);
  });
  test("files belong to their member's own folder", () => {
    assert.equal(ownShotFile("me/a.mp4", "me"), true);
    assert.equal(ownShotFile("you/a.mp4", "me"), false);
    assert.equal(ownShotFile("me/deep/a.mp4", "me"), false);
    assert.equal(ownShotFile(null, "me"), false);
  });
});
