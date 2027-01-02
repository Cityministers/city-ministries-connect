import { describe, expect, it } from "bun:test";

import { churchMediaFull } from "./church-media";

const photos = (n: number) => Array.from({ length: n }, () => ({ video: false }));
const videos = (n: number) => Array.from({ length: n }, () => ({ video: true }));

describe("churchMediaFull", () => {
  it("holds eight photos and videos in all", () => {
    expect(churchMediaFull(photos(7), "photo")).toBe(false);
    expect(churchMediaFull(photos(8), "photo")).toBe(true);
    expect(churchMediaFull(photos(8), "video")).toBe(true);
  });

  it("holds two videos at most, and still takes photos after that", () => {
    expect(churchMediaFull(videos(1), "video")).toBe(false);
    expect(churchMediaFull(videos(2), "video")).toBe(true);
    expect(churchMediaFull(videos(2), "photo")).toBe(false);
  });
});
