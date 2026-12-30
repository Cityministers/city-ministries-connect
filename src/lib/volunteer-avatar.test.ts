import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { volunteerAvatarUrl } from "./volunteer-avatar";

describe("public volunteer photos", () => {
  test("storage photo addresses hide the account identifier", () => {
    const url = volunteerAvatarUrl("entry-123", "private-account/avatar.jpg");
    assert.equal(url, "/api/volunteer-avatar/entry-123");
    assert.ok(!url?.includes("private-account"));
  });
  test("full storage addresses also hide the account identifier", () => {
    assert.equal(volunteerAvatarUrl("entry-123", "https://storage.example/storage/v1/object/sign/ministry-avatars/private-account/avatar.jpg?token=secret"),
      "/api/volunteer-avatar/entry-123");
  });
  test("existing external photos retain their address", () => {
    assert.equal(volunteerAvatarUrl("entry-123", "https://images.example/photo.jpg"), "https://images.example/photo.jpg");
  });
  test("missing photos stay absent", () => {
    assert.equal(volunteerAvatarUrl("entry-123", null), null);
  });
});