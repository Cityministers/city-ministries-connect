import { describe, expect, test } from "bun:test";

import { counted, shortCount } from "./counts";

describe("button counters", () => {
  test("counts under a thousand show whole", () => {
    expect(shortCount(0)).toBe("0");
    expect(shortCount(999)).toBe("999");
  });
  test("four digits and more shorten", () => {
    expect(shortCount(1000)).toBe("1K");
    expect(shortCount(1234)).toBe("1.2K");
    expect(shortCount(9999)).toBe("9.9K");
    expect(shortCount(12_345)).toBe("12K");
    expect(shortCount(999_999)).toBe("999K");
    expect(shortCount(1_250_000)).toBe("1.2M");
  });
  test("a button with no count shows only its word", () => {
    expect(counted("Amen", 0)).toBe("Amen");
    expect(counted("Comment", 4321)).toBe("Comment · 4.3K");
  });
});
