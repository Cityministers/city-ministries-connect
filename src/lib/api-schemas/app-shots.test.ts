import { describe, expect, test } from "bun:test";

import { NewShot, ownShotFile, shotHasPlace } from "./app-shots";

const base = {
  uploadId: "123e4567-e89b-42d3-a456-426614174000.mp4",
  kind: "tour" as const,
  title: "Our street",
  zip: "97201",
};

describe("shots", () => {
  test("a shot is between one and three minutes", () => {
    expect(NewShot.safeParse({ ...base, seconds: 59 }).success).toBe(false);
    expect(NewShot.safeParse({ ...base, seconds: 60 }).success).toBe(true);
    expect(NewShot.safeParse({ ...base, seconds: 180 }).success).toBe(true);
    expect(NewShot.safeParse({ ...base, seconds: 181 }).success).toBe(false);
  });
  test("an upload is named only as the server named it", () => {
    expect(NewShot.safeParse({ ...base, seconds: 90, uploadId: "../x.mp4" }).success).toBe(false);
  });
  test("a shot needs a city or a postal code", () => {
    expect(shotHasPlace("", "97")).toBe(false);
    expect(shotHasPlace("Portland", "")).toBe(true);
  });
  test("files belong to their member's own folder", () => {
    expect(ownShotFile("me/a.mp4", "me")).toBe(true);
    expect(ownShotFile("you/a.mp4", "me")).toBe(false);
    expect(ownShotFile("me/deep/a.mp4", "me")).toBe(false);
    expect(ownShotFile(null, "me")).toBe(false);
  });
});
