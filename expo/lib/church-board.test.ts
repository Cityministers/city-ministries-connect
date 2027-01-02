import { expect, test } from "bun:test";

import { waitingCount } from "./church-board-count";

test("everything still waiting on a board is counted once", () => {
  expect(waitingCount({ waiting: [1, 2], prayers: [1], requests: [1, 2, 3] })).toBe(6);
  expect(waitingCount({ waiting: [], prayers: [], requests: [] })).toBe(0);
});
