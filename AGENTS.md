<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep post-follow actions on post details and person-follow actions on authenticated member profile pages; this distinguishes content updates from author updates without duplicating follow controls.
- Use the shared ScriptureTextarea for scripture-enabled posting descriptions; it keeps insertion controls inside the writing field and restores editing focus after insertion.
- Fetch writing-box insertions through the YouVersion SDK using its accessible license-free version and retain the translation label in inserted text and motivation references; this avoids blocked licensed content and mislabelled quotations.
- Complete and reopen needs through authenticated owner-checked database functions; this keeps closure and selected conversation thank-you messages atomic and prevents unauthorized recipients.
- Keep neighborhood video files private and expose approved videos through short-lived signed URLs; this prevents pending uploads from becoming public before review.
- Lock document scrolling through the global aria-modal selector while a popup is open; this leaves only the popup scrollable and restores page scrolling when it closes.
- Scope each map layer's pins and its accompanying feed to live visible bounds, preserving a newly highlighted post; this keeps every map view uncluttered on entry and after navigation.
- The owner CMS lives at /cms behind an admin-role check in every server function (privileged client loaded only after the check); /admin redirects there, and editable page wording is read from site_content with translated fallbacks.
- Store ministry-category subscriptions separately from individual post follows and match category alerts to the member's city or postal code; this preserves neighborhood relevance without conflating a ministry type with one post.
- The homepage verse-of-the-day popup opens automatically once per day for signed-in members only, picks from a local verse list by day of year, and fetches live text through the YouVersion SDK, falling back to the stored text; this way the verse never shows up blank.
- Never call preventDefault on vite:preloadError; a prevented preload error makes the lazy page import resolve to nothing and blanks the screen. Stale-chunk recovery (inline script plus root error boundary) reloads via a sessionStorage counter — max 5 reloads per path with a short backoff so a reload can land after a rebuild, a spent counter forgotten after 30s, the counter cleared once the app mounts, and an explicit "Try again" always clearing it; when the counter runs out the script shows a visible "This page didn't load / Try again" overlay, because back-to-back import failures used to stop reloading and leave a blank page.

## Gift-skill affinity map
- Spiritual-gift → practical-skill weights live in `src/data/gift-skill-map.ts` (transcribed from the matcher workbook); `topAffinities()` ranks a member profile, `postGiftFit()` matches post text. App-only gifts map via `GIFT_ALIASES` (Hospitality → Service/Helps, Intercession → Healing/Miracles); broad abilities bridge via `ABILITY_BRIDGES`. Ministry suggestions cite the pairing as `fitBasis`; post cards show the "Fits your gifts" hint via `getPostGiftFit` only for signed-in non-owners with a walkthrough profile.
- Spiritual gifts render through GiftGroupPicker using GIFT_GROUPS (src/data/gift-groups.ts); merged cards map to multiple stored gift names so saved answers and the gift-skill matcher keep working.
- Maps are MapLibre with the keyless OpenFreeMap dark style, loaded through `loadMapLib()` in `src/lib/free-map.ts` (sets the worker URL) with no zoom control; never add a Google Maps script, which showed a "for development purposes only" watermark. Old zoom values pass through `mapZoom()`.
- `hideBrokenServerStorage()` runs at the top of the root component: some server runtimes expose a localStorage that throws, which crashed every server-rendered page inside the YouVersion provider.
- The phone app (`expo/`) shares the website's accounts and tables; it reads and writes only through operations declared with `apiHandlers` under `src/routes/api/public/app-*.ts` (schemas in `src/lib/api-schemas/`), so the CMS keeps controlling what the app shows and installed builds keep a stable contract.
- The phone app is dark in both appearances (`userInterfaceStyle: "dark"`, `useAppColorScheme()` always returns dark) and names each kind of post through `expo/lib/kinds.ts` (title, jewel tone, glyph); tabs and badges map over it.
- The phone app's map is one `CityMap` component: Apple Maps through `expo-maps` on iPhone (loaded behind an optional-module check), MapLibre 5 with the OpenFreeMap dark style in Quick view (`CityMap.web.tsx`; MapLibre 6 needs a separate worker file Metro cannot serve); the home screen's headline, tagline and ways to minister come from the `getHome` operation so the website keeps controlling them.
- The phone app draws every post and church icon through `expo/components/KindIcon.tsx` (lists, badges, Quick view map pins, web tab bar), from the same icon identifiers the website uses; the iPhone tab bar uses `assets/icons/praying-hands.png` for Prayers because Apple's symbol set has no praying hands. The iPhone map draws pins as Apple Maps annotations from pre-drawn images in `expo/assets/pins/` (one per website icon plus a `-chosen` version, looked up through `expo/lib/pin-images.ts`), because Apple's markers accept only Apple symbols; a new website icon needs a new pair of images.
- Phone screens that need an account render inside `expo/components/AuthGate.tsx` (sign-in, then the one-time name/place step, then back); posting limits live in `src/lib/api-schemas/app-posting.ts` and are mirrored for form messages in `expo/lib/limits.ts`; website and app both delete accounts through `src/lib/account.server.ts`, so the two never drift.
- Website and app register churches through `src/lib/church-register.server.ts` and file reports through `src/lib/report.server.ts`; one path each keeps the duplicate rule and hide-on-report identical. The app's opening pages are an overlay (`expo/components/Splash.tsx`) over the stack, not routes, so back never returns to them.
- The app's Contact and Report a problem messages go through `fileReport` into the Review Center with a topic label (`MESSAGE_TOPICS`); the bell list reads the website's `notifications` table and the server decides which app page a notice opens (`opensFor`), so installed builds never parse website links.
