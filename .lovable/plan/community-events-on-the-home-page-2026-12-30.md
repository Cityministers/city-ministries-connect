# Community events on the home page

## Goal
Add **Community events** directly below **City Ministers**, ahead of the Free section, with a **Post** button. Everyone can browse events, but only the owner of a church personally approved by Holly can publish them.

## Home page
- Match the app’s dark styling, readable text, and comfortable button sizes.
- Show a horizontally scrollable row of event cards beneath the Community events heading, with Post beside the heading.
- Each card shows its title, hosting church, local date and time, and location. Tapping opens its details.
- Keep the remaining home sections in their current order.

## Personal church approval
- Add an **Event posting approved** control to churches in the owner CMS.
- Start every church unapproved, including existing registrations. Registration, payment, and map listing do not count as approval.
- Only an administrator can grant or revoke approval. Ordinary members and church owners cannot approve themselves.
- Only the signed-in owner of an active, approved church can create or edit its events. Church members do not inherit posting permission.
- Revoking approval prevents further posting and removes that church’s events from public browsing until approval is restored.

## Posting and viewing
- Keep Post visible. Visitors are asked to sign in; people without an eligible church see a clear explanation rather than an unusable form.
- If an owner has multiple eligible churches, let them choose which one hosts the event.
- Collect title, description, local date and time, time zone, venue/address, city, and ZIP code.
- Show validation messages and a saving state; after publishing, open the event details and refresh the home list.
- Let the hosting owner edit or cancel an event. Canceled and past events stay out of the upcoming home list.
- Include the host’s church link on event details. Preserve member-blocking behavior when browsing.

## Four sample events for UI/UX testing
Show four clearly labeled **Sample event** cards using fictional church names and upcoming dates:
1. Community Dinner — Grace Neighborhood Church.
2. Neighborhood Cleanup — Hope Community Church.
3. Family Game Night — Cornerstone Fellowship.
4. Food Pantry Day — New Life Church.

Samples open sample details, do not send messages or accept registrations, and do not create fake church accounts. Keep them separate from saved real events and easy to remove after testing.

## Technical details
- The current church schema has a listing status but no separate event-approval field, and the database inspection found no event table. Add a default-false approval field on churches and a community-events table in Lovable Cloud.
- Store the host church, creating owner, event text, start time, time zone, venue, city, ZIP, and active/canceled status. Use row-level access rules plus server-side checks for approval, active church status, and ownership on every write; public reads enforce listing eligibility.
- Extend the existing admin-checked CMS functions for approval without changing church registration or payment rules.
- Declare mobile event operations under src/routes/api/public using the existing typed operation helpers and regenerate the phone client. Add event list, detail, create, edit, and cancel operations plus eligible-host lookup.
- Add the home event shelf, event detail screen, and posting/editing screen within the existing Expo structure. Keep sample fixtures separate from production records.

## Checks
- Test that registration alone cannot grant posting permission, only administrators can approve, and only an approved active church’s owner can publish or edit its events.
- Test approval revocation, canceling, past-event filtering, time-zone handling, and blocked-host filtering.
- Check Quick view at phone and tablet sizes: heading placement, all four samples, scrolling, sample details, Post explanations, and the approved-owner publishing flow.
- Check build results and relevant tests. Native-device behavior will be reported separately if not checked.
