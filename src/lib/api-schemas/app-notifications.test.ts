import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { opensFor } from "./app-notifications";

describe("where a notice opens in the app", () => {
  test("a new need nearby opens the Needs page", () => {
    assert.equal(opensFor("/needs"), "needs");
    assert.equal(opensFor("/needs?zip=97205"), "needs");
  });
  test("website-only pages open nothing", () => {
    assert.equal(opensFor("/messages/abc"), "");
    assert.equal(opensFor("/needs-board"), "");
    assert.equal(opensFor(""), "");
  });
});
