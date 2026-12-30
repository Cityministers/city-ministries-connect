import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { hasPlace, NewMinistry, NewNeed, NewPrayer, prayerAuthor, prayerStatus } from "./app-posting";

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
