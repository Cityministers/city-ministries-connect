# Sign-up and posting in the City Ministers app

## What I found

- The app today can only look: Home, Map, Needs, Prayers and Churches. It has no sign-in screen and no way to post.
- The website already has accounts (email and password, plus Google) and already lets members post ministries, needs and prayers. The app shares those same accounts and posts, so nothing needs to be rebuilt from scratch — the app needs its own screens for them.
- Apple sign-in is not offered anywhere yet. Apple requires it whenever Google sign-in is offered.

## What you will be able to do when this is built

### 1. Create an account and sign in
- A "Create account" and "Sign in" screen, reached from the home screen and from any Post button.
- Three ways in: Continue with Apple, Continue with Google, or email and password.
- Sign-up asks for name, city and ZIP code (the same first-time details the website asks for) and requires agreeing to the Terms and Privacy Policy.
- Email sign-ups get a "check your email to confirm" step, the same as the website. "Forgot password" sends a reset email.
- An account made on the website works in the app, and the other way round.
- Browsing stays open to everyone; an account is only needed to post.

### 2. Post from the app
- Three large buttons on the home screen: Start Ministering, Post a Need, Post a Prayer. The Needs and Prayers pages also get a Post button at the bottom.
- Start Ministering: choose one of the 30 ways to minister (or "something else"), title, description, city and ZIP, and an optional "My motivation" Bible passage, as on the website.
- Post a Need: title, description, city and ZIP.
- Post a Prayer: title, the prayer (up to 1000 characters), city and ZIP, an "Post anonymously" switch, and an optional church. A prayer sent to a church waits for that church's moderators, as it does on the website.
- Nothing is ever posted automatically: a post goes up only when the member taps Post. The Babysit caution shows before posting a Babysit ministry.
- The new post appears straight away in the lists and on the map.

### 3. Your account page
- A new "You" page: your name and city, your own posts (edit or delete each one), Sign out, and Delete account (Apple requires this inside the app).
- Links to the Terms and Privacy Policy.

## Left for the step after this
- Report a post and block a member (Apple requires these before the app can be submitted).
- Church prayer walls inside the app, messages, meetups, photos on posts, the gifts walkthrough.
- App icon, Android map, the Apple checklist and store listing.

## What I can and cannot check
- I can check everything in Quick view and email sign-in on the iPhone simulator.
- Apple and Google sign-in need a real phone build to be tested end to end; I will say so plainly when I report back.
- The website needs publishing afterwards so installed phones can reach the new posting features.

## Technical details
- Run the app's sign-in install (phone session helpers and server check), then build `expo/app/sign-in.tsx`, `sign-up.tsx`, `forgot-password.tsx`, and a `welcome` step for name, city and ZIP.
- Enable Apple as a sign-in provider alongside the existing Google and email; add the Apple button to the website's sign-in page too, so both offer the same methods. Apple and Google buttons follow each company's button rules.
- New signed-in operations under `src/routes/api/public/` (schemas in `src/lib/api-schemas/`), reusing the website's existing rules: `createMinistry`, `createNeed`, `createPrayer`, `listMyPosts`, `updateMyPost`, `deleteMyPost`, `getMe`, `updateMe`, `deleteMyAccount`. Each acts as the signed-in member so the existing access rules apply; suspended members stay blocked by the existing database rule; account deletion uses a privileged step only after the member is verified.
- City and ZIP are turned into a map position with the website's existing lookup, so new posts get a pin.
- The ministries list in the app gets the active-only filter before posting lands.
- Posting forms keep the keyboard clear of the fields, show the result at once, and show a plain message with Retry when a post fails.
- Tests for the posting rules (1000-character prayer limit, required title and place, church prayers start as pending, anonymous prayers never carry a name).
- No database table changes are expected; if a missing access rule turns up, it will be added as a small migration.
