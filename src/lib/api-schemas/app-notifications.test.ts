import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { opensFor } from "./app-notifications";

describe("where a notice opens in the app", () => {
  test("a new need nearby opens the Needs page", () => {
    assert.equal(opensFor("/needs"), "needs");
    assert.equal(opensFor("/needs?zip=97205"), "needs");
  });
  test("a notice about a church opens that church's page", () => {
    const id = "488e7073-7acd-4192-bf71-31419e3dcfaf";
    assert.equal(opensFor(`/church/${id}`), `church/${id}`);
    assert.equal(opensFor(`/church-board/${id}`), `church/${id}`);
    assert.equal(opensFor("/church/not-an-id"), "");
  });
  test("website-only pages open nothing", () => {
    assert.equal(opensFor("/messages/abc"), "");
    assert.equal(opensFor("/needs-board"), "");
    assert.equal(opensFor(""), "");
  });
});
