# Map cards, responding to prayers, church members and Free items

## 1. Map on the home page: icon, title, Open only

What I found: tapping a pin now shows a card with the icon, title and **Open**, then the poster's picture and name, then **Are you available?** and **Message**. The page that opens already shows the poster's picture, name and those two buttons.

Change:
- The card under the map goes back to one row: icon, title, **Open**. Nothing else.
- The poster's picture, name and the message buttons stay on the page that opens.
- The Map tab uses the same card, so it changes the same way.

## 2. Ways to respond to a prayer

What I found: a prayer page in the app shows only the words, the poster and Report / Block. The website's prayer already has a like count, comments ("Leave a kind word"), Share and a Message button that starts with "I'm praying for you." The app will use those same counts and comments, so website and app agree.

Prayer page, in this order (same layout as Free items and Stories):
- Poster's picture and name (opens their page)
- **Message** button, with the note already started as "I'm praying for you."
- **Praying**, **Comment**, **Share** in a row, with counts
- Comments list with a box to write one
- Report and Block stay at the bottom

Prayer cards in the Prayers list:
- A **Praying** button with its count and a **Message** button on each card, so people can respond without opening it.

Rules kept from the website:
- A prayer posted anonymously has no Message button, because that would reveal who posted it. Praying, Comment and Share still work.
- No buttons to message or pray on your own prayer.
- Blocked members cannot message, comment or be seen, as everywhere else.
- Signed-out visitors are sent to sign in first.

## 3. Church page: members and Free items

What I found: the church page lists Free items as tall rows, not the picture carousel the home page uses, and nothing shows who chose the church as their Home Church. Home Church choices are already saved on each member.

Members carousel:
- A **Members** row on every church page, with square pictures and names like "People offering to serve" on the home page, showing everyone who chose this church as their Home Church, with the number beside the title.
- Shown to signed-in members only; people you blocked are left out.
- Tapping someone opens their page when they have a ministry posted. Someone with no ministry has no page to open yet, so their card shows picture and name only.
- Empty church: one line, "No one has chosen this church as their Home Church yet", with a **Make this my Home Church** button.

Free items carousel:
- The church's Free items become the same picture carousel as the home page, with the gold plus button beside the title. Tapping a picture opens the item's page with Message, Amen, Comment and Share.
- Who may see the church's Free items and who may add one stays exactly as the church set it.
- Items waiting for approval stay as a list for the church and its moderators, with Approve and Decline.

## Checks

- Try each part in Quick view at two phone sizes with a temporary member: pin card, Praying on and off with the count, a comment, a message to a prayer's poster, an anonymous prayer with no Message button, the Members row, the Free carousel.
- Tests for the rules: anonymous prayers cannot be messaged, blocked members are left out of the Members row, a signed-out visitor gets no member list.

## Still waiting on you

The website publish from last time is still waiting for your yes (it makes a photo required for Free items, so TestFlight 1.0 testers can't post one until the next build). These changes reach phones only after that publish and, for the screens, a new app build.

## Technical details

- `expo/components/PinCard.tsx`: remove `PosterRow` and `QuickAsk`; no API change.
- New operations under `src/routes/api/public/`: `app-prayer-amen.ts` (toggle, backed by `post_reactions`, `post_type = 'prayer'`), `app-prayer-comments.ts` (list/add via server after the block check, backed by `post_comments`), and `contactPoster` widened to accept `kind: "prayer"` (already supported by `startConversationAbout`; refuses anonymous prayers on the server).
- `listPrayers` gains optional `praying`, `prayed`, `comments`, `anonymous` fields; additive, so installed builds keep working.
- `getChurch` gains an optional `members` list (name, picture address, person link), read only for a signed-in caller from `profiles.home_church_id`, minus `blockedBy`; pictures served through a caller-checked route like `minister-photo`, scoped to the church and member.
- Church page reuses `FreeShelf` card and the shared `Comments` component; no database migration expected.
- Regenerate the API contract; add schema tests beside `src/lib/api-schemas`.
