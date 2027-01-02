import { describe, expect, test } from "bun:test";

import { lengthProblem, shotKind, shotLength } from "./shot-words";

const limits = { min: 60, max: 180 };

describe("shots", () => {
  test("a shot is between one and three minutes", () => {
    expect(lengthProblem(59, limits)).toContain("between 1 and 3 minutes");
    expect(lengthProblem(60, limits)).toBe("");
    expect(lengthProblem(180, limits)).toBe("");
    expect(lengthProblem(181, limits)).toContain("3:01");
    expect(lengthProblem(null, limits)).not.toBe("");
  });
  test("lengths read as minutes and seconds", () => {
    expect(shotLength(84)).toBe("1:24");
  });
  test("an unknown kind is still a shot", () => {
    expect(shotKind("__unknown__")).toBe("Story");
  });
});
