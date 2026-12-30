import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { AreaDetailInput, areaZip, searchClause, searchTerm, waysMatching } from "./app-search";

const columns = { names: ["name"], text: ["description"] };

describe("list search", () => {
  test("a postal code matches from its start only", () => {
    assert.equal(searchClause("972", "zip", columns), 'zip.ilike."972%"');
  });
  test("a city search looks only at the city", () => {
    assert.equal(searchClause("Portland", "city", columns), 'city.ilike."%Portland%"');
  });
  test("searching everything covers name, wording, city and postal code", () => {
    assert.equal(
      searchClause("pearl", "any", columns),
      'name.ilike."%pearl%",description.ilike."%pearl%",city.ilike."%pearl%",zip.ilike."pearl%"',
    );
  });
  test("typed wildcards and quotes are matched as plain text", () => {
    assert.equal(searchTerm('  100%_"St. Mary\'s",(x)\\ '), "100 St. Mary's ,(x)");
    assert.equal(searchTerm(undefined), "");
  });
});

describe("searching needs by their icon", () => {
  const ways = [
    { id: "a-local-ride", label: "A Local Ride" },
    { id: "free-clothes", label: "Free Clothes" },
  ];
  test("the icon's title finds the needs filed under it", () => {
    assert.deepEqual(waysMatching("ride", ways), ["a-local-ride"]);
    assert.deepEqual(waysMatching("piano", ways), []);
    assert.deepEqual(waysMatching("", ways), []);
  });
});

describe("narrowing the home page to an area", () => {
  test("a ZIP code is kept, with wildcard characters removed", () => {
    assert.equal(areaZip(" 97201 "), "97201");
    assert.equal(areaZip("972%_"), "972");
  });
  test("fewer than three characters is not an area, so nothing is narrowed", () => {
    assert.equal(areaZip("97"), "");
    assert.equal(areaZip(undefined), "");
  });
});

describe("opening area search results", () => {
  test("a detail ID is optional so existing shelf calls remain valid", () => {
    assert.deepEqual(AreaDetailInput.parse({}), {});
    assert.deepEqual(AreaDetailInput.parse({ zip: "97205" }), { zip: "97205" });
    const id = "11111111-1111-4111-8111-111111111111";
    assert.deepEqual(AreaDetailInput.parse({ id }), { id });
    assert.equal(AreaDetailInput.safeParse({ id: "not-an-id" }).success, false);
  });
});
