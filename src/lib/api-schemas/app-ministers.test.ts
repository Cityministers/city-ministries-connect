import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { groupByOwner, MINISTER_LIMITS, ministerPhotoUrl, ownAvatarPath } from "./app-ministers";

const a = "11111111-1111-4111-8111-111111111111";
const b = "22222222-2222-4222-8222-222222222222";
const row = (id: string, owner: string, icon: string | null, place = "") => ({
  id,
  owner_id: owner,
  title: `t-${id}`,
  icon_id: icon,
  place,
});

describe("people offering their service", () => {
  test("picture links contain only the public post id, not an account or signed storage address", () => {
    const url = ministerPhotoUrl(b, "https://app.test/api/public/app-ministers");
    assert.equal(url, `https://app.test/api/public/minister-photo/${b}`);
    assert.equal(url.includes(a), false);
    assert.equal(new URL(url).search, "");
  });
  test("each person appears once, with an icon for everything they offer", () => {
    const people = groupByOwner([
      row("m1", a, "a-local-ride", "Portland"),
      row("m2", b, "babysit"),
      row("m3", a, "coffee-chat"),
    ]);
    assert.equal(people.length, 2);
    assert.deepEqual(
      people[0]?.offers.map((o) => o.wayId),
      ["a-local-ride", "coffee-chat"],
    );
    assert.equal(people[0]?.id, "m1");
    assert.equal(people[1]?.offers.length, 1);
  });
  test("a person's place comes from their newest ministry that has one", () => {
    const people = groupByOwner([row("m1", a, null, ""), row("m2", a, null, "Salem 97301")]);
    assert.equal(people[0]?.place, "Salem 97301");
  });
  test("the row and each person's icons are capped", () => {
    const many = Array.from({ length: 10 }, (_, i) => row(`m${i}`, a, null));
    assert.equal(groupByOwner(many)[0]?.offers.length, MINISTER_LIMITS.offers);
    const crowd = Array.from({ length: 30 }, (_, i) => row(`m${i}`, `owner-${i}`, null));
    assert.equal(groupByOwner(crowd).length, MINISTER_LIMITS.people);
  });
  test("only a picture in the member's own folder is shown", () => {
    assert.equal(ownAvatarPath(a, `${a}/avatar-1.jpg`), `${a}/avatar-1.jpg`);
    assert.equal(ownAvatarPath(a, `${b}/avatar-1.jpg`), null);
    assert.equal(ownAvatarPath(a, `${a}/../${b}/x.jpg`), null);
    assert.equal(ownAvatarPath(a, null), null);
    assert.equal(
      ownAvatarPath(a, `https://x.test/storage/v1/object/sign/ministry-avatars/${a}/p.jpg?token=1`),
      `${a}/p.jpg`,
    );
    assert.equal(ownAvatarPath(a, "https://elsewhere.test/pic.jpg"), null);
  });
});
