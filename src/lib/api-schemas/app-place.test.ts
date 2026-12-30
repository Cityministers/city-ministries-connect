import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PlaceInput, splitPlace } from "./app-place";

const countries = [
  { code: "NG", name: "Nigeria" },
  { code: "CA", name: "Canada" },
  { code: "GE", name: "Georgia" },
  { code: "US", name: "United States" },
];

describe("a typed place for the map", () => {
  test("a postal code alone is looked up in the US", () => {
    assert.deepEqual(splitPlace(" 97205 ", countries), {
      query: "97205",
      country: "US",
      named: false,
    });
  });
  test("a city and country are split at the last comma", () => {
    assert.deepEqual(splitPlace("Lagos, Nigeria", countries), {
      query: "Lagos",
      country: "NG",
      named: true,
    });
    assert.deepEqual(splitPlace("Toronto, ON, canada", countries), {
      query: "Toronto, ON",
      country: "CA",
      named: true,
    });
  });
  test("a state abbreviation is never read as a country", () => {
    assert.deepEqual(splitPlace("Portland, OR", countries), {
      query: "Portland, OR",
      country: "US",
      named: false,
    });
    assert.deepEqual(splitPlace("Toronto, CA", countries), {
      query: "Toronto, CA",
      country: "US",
      named: false,
    });
  });
  test("common short names for a country are understood", () => {
    assert.equal(splitPlace("London, UK", countries).country, "GB");
    assert.equal(splitPlace("Austin, USA", countries).country, "US");
  });
  test("a country with nothing before it stays whole", () => {
    assert.deepEqual(splitPlace("Nigeria", countries), {
      query: "Nigeria",
      country: "US",
      named: false,
    });
  });
  test("the typed place has a length limit", () => {
    assert.equal(PlaceInput.safeParse({ q: "a" }).success, false);
    assert.equal(PlaceInput.safeParse({ q: "x".repeat(121) }).success, false);
    assert.equal(PlaceInput.safeParse({ q: "97205" }).success, true);
  });
});
