# App polish: counters, titles, profile videos, and full Shots pages

## What I found

- **Amen / Comment counters**: each button shows "Comment · 3" in large bold text inside a half-width button, so the number drops to a second line. Same on event pages, Free item pages and people's profiles.
- **Event titles**: the home event cards use a large heading size with no line limit, so most titles wrap to two lines.
- **Post a Need icons**: each icon card is 108 wide with 15-size text, which is just too narrow for "Community Service".
- **Your profile page**: lists "Your videos" with Open and Delete, but has no button to post one. Today the only way in is the gold plus on the home page's Shots row.
- **Donate button**: it is already gone from the app's code (home page and menu) since the last change. I will confirm the home page in the preview during this work and, if it still shows, find what is keeping the old page alive.
- **Shots play page**: only has Play, Share, and a plain "Posted by" name. No Amen, Comment, Message or picture of the poster.

## What will change

### 1. Amen and Comment buttons (every post page)
- Slightly smaller label so the word and its number always sit on one line.
- Large numbers shorten: 999, then 1.2K, 12K, 1.2M.
- Applied once in the shared button, so events, Free items, people's profiles and Shots all match.

### 2. Event titles
- Home event cards: smaller title kept to a single line, ending in "…" when too long. The picture stays.
- The full title still shows on the opened event page, at a slightly reduced size.

### 3. Post a Need icon row
- Icon cards a little wider and the label a little smaller, so "Community Service" breaks between the two words instead of mid-word.

### 4. Videos on profiles
- **Your profile page** gets a **Post a video** button beside "Your videos".
- The post-a-video form gets one switch: **Also show on the home page** (on by default). Off means the video lives only on your profile.
- **People's profile pages** get a **Videos** row showing that person's approved videos; tapping one opens its play page.
- Videos still wait for approval before anyone else can see them, same as today.
- Profile-only videos are never shown in the home Shots row or home search.

### 5. Shots play page
Laid out like the Free item and event pages:

```text
[ video picture with Play ]
KIND · PLACE
Title
Description
[poster's picture]  Poster's name
[ Message ]                (main button)
[ Amen · 12 ] [ Comment · 3 ]
[ Share ]
Comments list + write a comment
More options → Report / Block
```

- **Message** opens a conversation with the poster about that video (skipped on your own video, which keeps Remove).
- **Amen** works like on Free items: one per member, count visible to all.
- **Comments**: members can comment, delete their own, and report others'.
- Blocked members cannot message, Amen or comment on each other's videos, and sample videos show sample comments only.

### 6. Donate check
- Open the home page in the preview after the changes and confirm only Start Ministering, Post a Need and Post a Prayer remain.

## Technical details

- `expo/components/PersonActions.tsx` `Choice`: font 15/20, `numberOfLines={1}`, `adjustsFontSizeToFit`; new `shortCount()` helper in `expo/lib` with a test; callers switch to it.
- `expo/components/EventShelf.tsx` `EventCard`: title 17/22, `numberOfLines={1}`, block min-height reduced; `expo/app/events/[id].tsx` title size reduced.
- `expo/components/NeedIconPicker.tsx`: card width 108 → 118, label 15 → 14, loading placeholders to match.
- Migration (additive):
  - `neighborhood_videos.on_home boolean not null default true`.
  - `shot_amens` (video_id, giver_id, unique pair) and `shot_comments` (video_id, author_id, body, status), both cascading from `neighborhood_videos` and `auth.users`; members get SELECT and own-row DELETE only, inserts are server-only (same pattern as `free_item_amens` / `free_item_comments`).
  - `conversations.shot_id uuid null` referencing `neighborhood_videos` (like `event_id`, `free_item_id`).
  - `shot_counts(ids uuid[])` SECURITY DEFINER, like `free_item_counts`.
- Schemas in `src/lib/api-schemas/app-shots.ts`: `Shot` gains `authorPhotoUrl`, `amens`, `amened`, `comments`, `onHome`; `NewShot` gains optional `onHome`; `ShotsInput` gains optional `person` (a ministry post id, resolved to its owner on the server through `people.server.ts`).
- Routes: `app-shots.ts` (home list filters `on_home`, `person` filter lists that owner's approved videos), new `app-shot-amen.ts`, `app-shot-comments.ts`, `app-shot-contact.ts`, each checking `blocks.server.ts` first; a block-filtered `shot-author-photo.$id.ts` route reusing `avatar-photo.server.ts`.
- `src/lib/report.server.ts` gains a `shotComment` kind; `src/lib/account.server.ts` needs no change because the new tables cascade.
- Phone: `expo/app/shots/[id].tsx` rebuilt with the shared `Comments` component, `useShotAmen` (modelled on `useFreeAmen`), `expo/app/shots/contact/[id].tsx`; `expo/app/shots/new.tsx` gets the switch; `expo/app/you.tsx` gets the button; `expo/app/minister/[id].tsx` gets the Videos row.
- Checks: schema tests (`bun test src/lib/api-schemas`), phone tests, typecheck, an API script as two temporary members (Amen, comment, message, block, profile-only video hidden from home), then Quick view at 402 and 320 wide.
