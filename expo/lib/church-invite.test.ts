import { describe, expect, test } from "bun:test";

import { emailLink, INVITE_SUBJECT, INVITE_URL, leaderInvite } from "./church-invite";
import { textLink } from "./contact-share";

describe("church leadership invite", () => {
  test("the invitation carries the link to register", () => {
    expect(leaderInvite()).toContain(INVITE_URL);
  });
  test("email opens with no recipient and the words typed in", () => {
    const link = emailLink(INVITE_SUBJECT, leaderInvite());
    expect(link.startsWith("mailto:?subject=")).toBe(true);
    expect(decodeURIComponent(link.split("&body=")[1] ?? "")).toBe(leaderInvite());
  });
  test("a text message opens with no number and the words typed in", () => {
    const link = textLink("", leaderInvite());
    expect(link.startsWith("sms:?&body=")).toBe(true);
    expect(decodeURIComponent(link.slice("sms:?&body=".length))).toBe(leaderInvite());
  });
});
