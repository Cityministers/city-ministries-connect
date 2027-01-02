import assert from "node:assert/strict";
import { test } from "node:test";
import {eventHostAllowed,localEventTime,EventInput,mediaRoom,ownMedia,NewEventComment} from "./app-events";
import { opensFor } from "./app-notifications";
test("registration alone never allows event posting",()=>assert.equal(eventHostAllowed({owner_id:"owner",status:"active",events_approved:false},"owner"),false));
test("only an approved active church owner can post",()=>{assert.equal(eventHostAllowed({owner_id:"owner",status:"active",events_approved:true},"owner"),true);assert.equal(eventHostAllowed({owner_id:"owner",status:"active",events_approved:true},"member"),false);assert.equal(eventHostAllowed({owner_id:"owner",status:"inactive",events_approved:true},"owner"),false);assert.equal(eventHostAllowed(null,"owner"),false);});
test("revoking approval removes posting permission",()=>assert.equal(eventHostAllowed({owner_id:"owner",status:"active",events_approved:false},"owner"),false));
test("church local event time is preserved in winter and summer",()=>{assert.equal(localEventTime("2027-01-15 18:00","America/Los_Angeles"),"2027-01-16T02:00:00.000Z");assert.equal(localEventTime("2027-07-15 18:00","America/Los_Angeles"),"2027-07-16T01:00:00.000Z");});
test("nonexistent daylight saving time and bad dates are rejected",()=>{assert.equal(localEventTime("2027-03-14 02:30","America/Los_Angeles"),null);assert.equal(localEventTime("2027-02-30 18:00","UTC"),null);assert.equal(localEventTime("bad","UTC"),null);assert.equal(localEventTime("2027-01-15 18:00","bad"),null);});
test("posting requires a host and event location",()=>assert.equal(EventInput.safeParse({churchId:"",title:"Dinner",description:"",localTime:"2027-01-15 18:00",timeZone:"UTC",venue:"",city:"",zip:""}).success,false));

const photos = (n: number) => Array.from({ length: n }, () => ({ kind: "photo" }));
test("an event holds at most eight photos and videos", () => {
  assert.equal(mediaRoom(photos(7), "photo"), true);
  assert.equal(mediaRoom(photos(8), "photo"), false);
  assert.equal(mediaRoom(photos(8), "video"), false);
});
test("an event holds at most two videos", () => {
  assert.equal(mediaRoom([{ kind: "video" }], "video"), true);
  assert.equal(mediaRoom([{ kind: "video" }, { kind: "video" }], "video"), false);
  assert.equal(mediaRoom([{ kind: "video" }, { kind: "video" }], "photo"), true);
});
test("an event shows a file only from its own folder", () => {
  assert.equal(ownMedia("e1/a.jpg", "e1"), true);
  assert.equal(ownMedia("e2/a.jpg", "e1"), false);
  assert.equal(ownMedia("e1/../e2/a.jpg", "e1"), false);
});
test("an event comment has 1 to 600 characters", () => {
  const id = "00000000-0000-4000-8000-000000000000";
  assert.equal(NewEventComment.safeParse({ id, body: "   " }).success, false);
  assert.equal(NewEventComment.safeParse({ id, body: "x".repeat(600) }).success, true);
  assert.equal(NewEventComment.safeParse({ id, body: "x".repeat(601) }).success, false);
});
test("a comment notice opens its event in the app", () => {
  assert.equal(
    opensFor("/events/0AAAAAAA-0000-4000-8000-000000000000"),
    "events/0aaaaaaa-0000-4000-8000-000000000000",
  );
});

test("a moderator of an approved church can post its events", () => {
  assert.equal(eventHostAllowed({ owner_id: "owner", status: "active", events_approved: true }, "mod", true), true);
});
test("moderating a church that is not approved for events allows nothing", () => {
  assert.equal(eventHostAllowed({ owner_id: "owner", status: "active", events_approved: false }, "mod", true), false);
  assert.equal(eventHostAllowed({ owner_id: "owner", status: "inactive", events_approved: true }, "mod", true), false);
});
