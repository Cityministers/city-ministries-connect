# Anonymous giveaways, photo safety, people on posts, hearts, Home Church

## What I found in the app today
- Free items: the photo is optional and the giver's name always shows.
- Nothing checks photos or videos for nudity or violence automatically. Videos wait for your approval; photos go straight up.
- The map's pin card shows only the post title. Post pages show a plain "Posted by ..." line and a small "Message this member" link.
- Names and faces on posts cannot be tapped.
- The website has star reviews tied to meetups; the app has no ratings and no "Agree" step.
- There is no Home Church setting. The header shows the words "City Ministers" with the bell and menu.
- The app has no place to upload a profile picture (only the website does).

## What will change

### 1. Free items
- A photo is required. No photo, no post (checked in the form and again on the server).
- New switch on the form: **Give anonymously**. The item shows "Anonymous giver" with a plain face, no link to a profile. People can still press Message; the giver's name stays hidden in that conversation until the giver chooses to reply with it. You (admin) and the church approving the item still see who posted.

### 2. Nudity and violence scan
- Every new photo is checked automatically before it appears: Free items, event photos, church photos, profile pictures (website upload), contact photos excluded (private).
- Videos (Shots and event videos): the phone sends three still frames with the upload and those are checked. Shots still wait for your approval as today. A video sent without frames (older app build) is held for review instead of shown.
- A photo or video that fails is refused with a clear message ("This picture can't be posted. Choose a different one.") and nothing is stored. If the check itself is unavailable, the upload is held for your review in the CMS rather than let through.

### 3. Map pin card and post pages
- Tapping a pin shows the poster's picture and name, the post title, and two buttons: **Message** and **Are you available?**
- **Message** becomes a real button on ministry and need pages (and the pin card), matching Free items and events.
- **Are you available?** sits above Message and sends that exact line in one tap (no typing box), then shows "Sent. Find the answer under Messages." It follows the same block rules as every message and cannot be sent twice in a row to the same post.
- Prayer posts marked anonymous keep showing no name or face.

### 4. Tap a face or name to open the profile
- On posts, Free items, events, Shots, comments and the pin card, the picture and name open that person's profile. Anonymous posts and blocked members do not link.

### 5. Agree, then hearts
- In a conversation about a free item or a service (ministry post), the poster sees an **Agree** button: "Agree to give this to <name>" / "Agree to serve <name>".
- Before confirming, the poster reads: "Only <name> will be able to leave hearts and a review on your profile for this. No one else can."
- After Agree, that one person gets a notice and a **Leave hearts** button: 1 to 5 hearts and an optional short note. One review per agreement; it can be reported.
- A free item can be agreed with one person only and is then marked taken. A service can be agreed with many people, one at a time.
- Profiles show the average as hearts under the picture with the number of reviews, and the notes below.
- Enforced on the server and in the database: a review is accepted only from the person named in an agreement, never the poster, never a blocked member.

### 6. Home Church and the header
- New **Home Church** row in the hamburger menu: search for a church and set it as yours, change it, or remove it. One home church per member.
- The words "City Ministers" in the header are replaced by the gold pin app logo.
- A **home** button joins the bell and menu. It opens your home church's full profile page with its boards. With no home church chosen yet, it opens the Home Church picker.

### 7. Comment check
- Test adding, reading and reporting a comment on Free items, events and Shots in the preview with two temporary members (removed afterwards), and fix anything that fails.

## Order of work
1. Database changes and photo/video scan.
2. Free item rules (photo required, anonymous).
3. Pin card, Message and "Are you available?", tappable faces.
4. Agree and hearts.
5. Home Church and header.
6. Comment test, full check at two phone sizes, regenerate the app contract, publish reminder.

## Technical details
- Migration (additive): `church_free_items.anonymous boolean default false`; `profiles.home_church_id uuid null -> churches(id) on delete set null`; new `agreements` (poster_id, receiver_id, conversation_id, free_item_id or ministry_id, unique per conversation, unique per free item) and `agreement_reviews` (agreement_id unique, reviewer_id, reviewee_id, hearts 1-5, note, status). Members read their own agreements; approved reviews readable to signed-in members; all inserts server-only after owner, receiver and block checks. Both cascade from `profiles`.
- `heart_summary(ids uuid[])` security-definer function for counts and averages.
- Scan: `src/lib/media-scan.server.ts` calling a vision model through the Lovable AI Gateway with a strict allow/refuse/unsure answer; called from `storeFreePhoto`, event media, church media, the shot submit path and the website avatar upload. "unsure" or an error sets status `pending`.
- Phone frames with `expo-video-thumbnails` (needs a new native build; Quick view falls back to held-for-review).
- `NewFreeItem.photo` becomes required only for new app builds via a new field rule; older builds get a clear 400 message. Anonymous items return no giver name, no giver photo URL and no person link.
- Feed/pin responses gain `authorPhotoUrl` and `personId` (the existing post-scoped, block-filtered photo route pattern); `sendQuickMessage` operation reuses `conversations.server.ts`.
- `getHomeChurch` / `setHomeChurch` operations; header logo from `expo/assets/icon.png`.
- Tests for: photo required, anonymous hides the giver, only the agreed receiver may review, one review per agreement, heart average.

## Optional ideas
- Let members upload a profile picture from the app (today only the website can).
- Show hearts on the "People offering to serve" cards.
