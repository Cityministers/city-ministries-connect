import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { EditMyPost, hasPlace, needIcon, NewMinistry, NewNeed, NewPrayer, prayerAuthor, prayerStatus } from "./app-posting";

const place = { city: "Portland", zip: "97205" };

describe("posting from the phone app", () => {
  test("a prayer may be 1000 characters and no longer", () => {
    assert.ok(NewPrayer.safeParse({ title: "Healing", body: "a".repeat(1000), ...place }).success);
    assert.ok(!NewPrayer.safeParse({ title: "Healing", body: "a".repeat(1001), ...place }).success);
  });
  test("a post needs a title", () => {
    assert.ok(!NewNeed.safeParse({ title: " ", description: "I need a ride to the clinic.", ...place }).success);
    assert.ok(!NewMinistry.safeParse({ title: "", description: "I can drive neighbors.", ...place }).success);
    assert.ok(NewNeed.safeParse({ title: "Ride", description: "I need a ride to the clinic.", ...place }).success);
  });
  test("a post needs a city or a postal code", () => {
    assert.equal(hasPlace("", ""), false);
    assert.equal(hasPlace("P", "97"), false);
    assert.equal(hasPlace("Portland", ""), true);
    assert.equal(hasPlace("", "1000"), true);
  });
  test("a prayer sent to a church starts as pending", () => {
    assert.equal(prayerStatus("9b2f6c1e-0000-4000-8000-000000000000"), "pending");
    assert.equal(prayerStatus(undefined), "active");
    assert.equal(prayerStatus(null), "active");
  });
  test("an anonymous prayer never carries a name", () => {
    assert.equal(prayerAuthor(true, "Holly"), null);
    assert.equal(prayerAuthor(false, "Holly"), "Holly");
  });
});

import { NewChurch, NewReport, reportTarget } from "./app-posting";

describe("church registration and reports", () => {
  test("a church needs a name and a postal code", () => {
    assert.equal(NewChurch.safeParse({ name: "Pearl Church", zip: "97205" }).success, true);
    assert.equal(NewChurch.safeParse({ name: "Pearl Church", city: "Portland" }).success, false);
    assert.equal(NewChurch.safeParse({ name: "P", zip: "97205" }).success, false);
  });
  test("a report needs a known reason and at least ten characters of detail", () => {
    const id = "00000000-0000-4000-8000-000000000000";
    assert.equal(NewReport.safeParse({ kind: "need", id, reason: "scam", details: "Asks for gift cards." }).success, true);
    assert.equal(NewReport.safeParse({ kind: "need", id, reason: "scam", details: "bad" }).success, false);
    assert.equal(NewReport.safeParse({ kind: "need", id, reason: "boring", details: "Asks for gift cards." }).success, false);
  });
  test("a reported prayer is filed as other; needs and ministries keep their type", () => {
    assert.equal(reportTarget("prayer"), "other");
    assert.equal(reportTarget("need"), "need");
    assert.equal(reportTarget("ministry"), "ministry");
  });
});

describe("the icon a need is filed under", () => {
  const known = ["a-local-ride", "babysit"];
  test("an icon from the list is kept", () => {
    assert.equal(needIcon("babysit", known), "babysit");
  });
  test("an icon that is not on the list is refused", () => {
    assert.equal(needIcon("made-up", known), undefined);
  });
  test("an older app that sends no icon still posts, with none", () => {
    assert.equal(needIcon(undefined, known), null);
  });
});

describe("editing a prayer", () => {
  const id = "3f2b8c1e-6a4d-4e2a-9b7c-1d2e3f4a5b6c";
  test("allows a prayer title and words longer than a ministry's", () => {
    const long = { id, title: "Pray for my mother's surgery on Friday", description: "x".repeat(900) };
    assert.equal(EditMyPost.safeParse({ kind: "prayer", ...long }).success, true);
    assert.equal(EditMyPost.safeParse({ kind: "need", ...long }).success, false);
  });
  test("refuses a prayer with too few words", () => {
    assert.equal(EditMyPost.safeParse({ kind: "prayer", id, title: "Pray", description: "abc" }).success, false);
  });
});
