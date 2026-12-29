# City Ministers for iPhone

## What you asked for

1. An iPhone app first (Android later), standing on its own with its own accounts and content.
2. A review of anything that could stop Apple from approving it.
3. A free map in place of the one that reads "for development purposes only".
4. No white zoom buttons on the map.
5. Spiritual Rant hidden for now.

## One thing to confirm before approving

You chose a separate app. That means the iPhone app starts empty: the members, ministries, needs, prayers and churches already on cityministers.com will not appear in it, and people will need a new account in the app. If you would rather have the app show the same people and posts as the website, reject this plan and say so; the rest of the plan stays the same.

## Part 1: Changes to the website

- **Free map.** Replace Google Maps on all three maps (the main map, the meetups map and the meetup pin picker) with a free OpenStreetMap-based map in a dark style that fits the cathedral glow look. Pins, the square ministry icons, the "only what's in view" filtering and the feeds under the map keep working as they do now. The credit line the free map requires stays visible.
- **Zoom buttons.** Remove the white plus/minus buttons from all three maps. Pinch, scroll and double-tap zoom still work.
- **Spiritual Rant.** Remove it from the menu and the homepage, and send anyone who opens its address back to the homepage. The feature itself is kept so it can be switched back on later.
- **Privacy policy page.** Add a standalone privacy policy page linked from the footer and sign-up. Apple requires a link to one.

## Part 2: The iPhone app, first version

Screens:

- Sign in and create account: Sign in with Apple, Google, and email
- Map with ministry, need and prayer pins, in the same dark look
- Ministry, need and prayer posts: view, create, share
- Church pages with their prayer wall
- Profile, including delete account
- Terms and privacy policy

Left out of the first version: Spiritual Rant, Donate, the gifts walkthrough, meetups, community rooms, volunteer projects, neighborhood videos, reviews, the admin CMS. Each can follow once the app is approved.

## Part 3: What Apple checks, and how the app meets it

| Apple requirement | Website today | In the app |
| --- | --- | --- |
| Sign in with Apple when Google sign-in is offered | Google and email only | Apple, Google and email, Apple shown equally |
| Delete account inside the app | Present on the profile page | Included on the profile screen |
| Report offensive posts | Report-abuse page exists | Report button on every post and profile |
| Block another member | Missing | Block on every post and profile; blocked members' posts disappear at once |
| Members agree to rules against abusive content | Terms page exists | Agreement step at sign-up |
| Act on reports within 24 hours | Prayer moderation only | Reports reach you by email and a review list |
| Privacy policy link | Missing | Added (Part 1) and linked in the app |
| Plain reasons for location, camera and photo access | Not applicable | Written for each permission the app uses |
| No placeholder or "development" content | Map watermark | Free map, no watermark |
| Payments outside Apple's system | Donate page with $10/$25/$50 | Donate left out of the app |
| AI features reviewed for safety | Spiritual Rant | Left out |

## What I need from you

- A paid Apple Developer account in your name or your organization's; I cannot create it.
- A support email address to show on the App Store listing.
- An app icon, or approval to make one from the current City Ministers mark.

## Build order

1. Website: free map, zoom buttons removed, Spiritual Rant hidden, privacy policy page. Check each map in the preview.
2. Set up the iPhone app beside the website and its own accounts and content.
3. Sign-in screens with Apple, Google and email.
4. Map and posts.
5. Church pages and prayer walls.
6. Profile, delete account, report, block, terms agreement.
7. Run through Apple's checklist, then prepare the store listing.

## Technical details

- Web maps: `src/components/LiveMap.tsx`, `src/components/meetup/MeetupsMap.tsx`, `src/components/meetup/MeetupPinPicker.tsx` move from the Google Maps script to MapLibre with the keyless OpenFreeMap `dark` style (worker URL set for Vite, attribution control on). `zoomControl: true` is set in all three today; no navigation control is added in the replacement. Marker icon builders in LiveMap are ported to HTML markers.
- Address lookup in `src/lib/geocode.server.ts` runs on the server and is not the source of the watermark; it stays unchanged. "Open in Maps" links stay.
- Rant: remove the entry in `src/components/SiteNav.tsx` and the link in `src/routes/index.tsx`; `src/routes/rant.tsx` redirects to `/` in `beforeLoad`. Server functions stay.
- Privacy page: new `src/routes/privacy.tsx`, written from the publish settings and the tools the site loads.
- Phone app: scaffolded as an Expo app in this project (`expo/`), following the stack-expo, stack-expo-backend, expo-backend-api, supabase-auth-expo, apple-sign-in-button, google-sign-in-button, expo-store-compliance and expo-store-publishing guides, read at build time. Apple sign-in provider enabled in Lovable Cloud.
- Standalone content: new app-only tables (posts, churches, prayers, profiles, reports, blocks) with row-level security and grants, reached through declared routes under `src/routes/api/public/`. To verify first in step 2: whether app accounts can be kept apart from website accounts on the one Lovable Cloud instance this project has; if they cannot, app accounts share the sign-in system but still see only app content, and I will tell you before going further.
- Blocks filter posts in the server routes, not only on screen.

## Optional ideas

- Add member blocking to the website as well.
- Restyled dark zoom buttons instead of none.
