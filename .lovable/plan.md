# Homepage section controls and searchable lists

## Goal
Give each content section on the phone app's home page the same simple way to browse, search and add something, so the sections remain useful as more cities, states and countries join.

## Homepage controls
Add one shared section-header layout to **Stories**, **Community events**, **Free** and **People offering to serve**:

```text
Section title
[View]                         [search] [+]
```

- **View** opens that section's full list.
- The **search** icon opens the same full list with its search field ready for typing.
- The **gold round plus** opens the existing creation flow:
  - Stories → **Post a video**.
  - Community events → **Post community event**.
  - Free → **Post free item**.
  - People offering to serve → **Start Ministering**.
- Put the controls below the title rather than squeezing the long People title beside buttons. Every control has at least a 44 pt touch target and a clear accessibility label.
- Move the existing Events and Free plus buttons into this shared action row. Move the Stories plus out of the first story card into the same header, so there is only one add control.
- Keep the current homepage order, card designs, pictures and sample content. The Community map and Create a post section stay unchanged.
- Churches is not currently a home-page shelf. Its existing searchable Churches tab, top home-page church search and **Register a church** flow remain unchanged; this request does not add another Churches row.

## Full searchable section pages
Add full-list pages for **Events**, **Free**, **Stories** and **People offering to serve**, using the existing cards and opening the existing detail pages.

Each page has:
- A native back/title header, with content clear of the phone clock and system edges.
- The existing search-field style and compact filter choices appropriate to the section.
- A 350 ms typing delay, matching the existing boards, so each keystroke is not a separate request.
- Loading placeholders, a useful no-results state with **Show all**, and **Try again** after a failed read.
- **Load more** with a stable cursor, rather than silently stopping at the current home-shelf limits. The home rows keep their small limits.
- Sample items only where they are already enabled and only when no real search/area filter is active; they remain identified as samples and are not mixed into real search results.

### Search choices
- **Events:** search the title, hosting church, venue, city or ZIP/postal code; filters for All, Church, City and ZIP/postal code. Only upcoming active events from approved hosting churches appear.
- **Free:** search the item title, description, city or ZIP/postal code; filters for All, City and ZIP/postal code. This remains the community Free board: church-board items, taken items and blocked givers stay out.
- **People:** search a person's name where the caller may see it, ministry titles, city or ZIP/postal code; filters for All, Name, Ministry, City and ZIP/postal code. Only people with active ministries appear, with the existing sign-in, block, name and photo privacy rules.
- **Stories:** search the title, description, city or ZIP/postal code; filters for All, City and ZIP/postal code. Only approved stories chosen for the home page appear; profile-only videos remain on the person's profile.

## Technical details
- Add a shared `SectionHeader` for the title, **View**, search and plus controls, and reuse the existing `SearchField` and filter-chip styling on the new pages.
- Add `events/index.tsx`, `free/index.tsx`, `shots/index.tsx` and a People list route; keep the existing `/events/[id]`, `/free/[id]`, `/shots/[id]` and `/minister/[id]` detail routes unchanged.
- Extend `listCommunityEvents`, `listFreeItems`, `listMinisters` and `listShots` with optional search and cursor inputs and an optional next cursor in their outputs. Existing callers remain valid because the new fields are optional; current `id`, `zip`, `person` and detail behavior stays intact.
- Keep filtering server-side, including block checks and visibility rules. No database table, row-level-security or CMS change is needed.
- Regenerate the typed phone API client after the operation changes.
- Add focused tests for search terms, section-specific visibility, cursor ordering and the destination of each plus button.

## Verification
- Check all four home sections in Quick view at 402 px and 320 px, and at tablet width: titles do not collide with controls, the clock does not cover anything, and every target is usable.
- For each section, verify **View**, search-icon focus, every filter, no results, failed reads, **Load more**, opening an item/person and returning.
- Verify each plus opens the correct existing form; event posting still requires an approved hosting church, and the other creation flows keep their current sign-in and permission checks.
- Verify profile-only Stories, church Free items and blocked people do not leak into the new lists.
- Run the phone typecheck, lint, server/phone tests and generated-client contract check.
- Real iPhone and Android behavior will remain unconfirmed unless checked on those devices.
