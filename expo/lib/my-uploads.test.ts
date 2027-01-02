import { expect, test } from "bun:test";

import { freeState, shotState } from "./my-uploads-words";

test("a member's shot says whether it is showing, waiting or taken down", () => {
  expect(shotState({ state: "approved", place: "Portland 97205" })).toBe("Showing · Portland 97205");
  expect(shotState({ state: "pending", place: "Portland" })).toBe("Waiting for approval");
  expect(shotState({ state: "hidden", place: "" })).toBe("Taken down after review");
});

test("a member's free item names the board it is on or waiting for", () => {
  expect(freeState({ state: "active", church: null })).toBe("On the community Free board");
  expect(freeState({ state: "pending", church: { id: "x", name: "Grace Chapel" } })).toBe(
    "Waiting for Grace Chapel's approval",
  );
  expect(freeState({ state: "active", church: { id: "x", name: "Grace Chapel" } })).toBe(
    "On Grace Chapel's Free board",
  );
});
