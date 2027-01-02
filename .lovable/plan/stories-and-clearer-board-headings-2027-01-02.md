# Stories and clearer board headings

## Changes

1. **Rename Shots to Stories wherever members see it.**
   - Update the home section, plus-card label, sample notices, loading and empty messages, video-posting guidance, removal/report labels and the generic video-kind label.
   - Keep existing videos, comments, Amens, messages, approval rules and profile-only posting unchanged.
   - Keep “Post a video” on the profile; it already describes the action clearly.

2. **Give Churches, Needs and Prayers one clear title each.**
   - Put the action on its own line below the title: **Register a church**, **Post a Need** or **Post a Prayer**.
   - Keep the search field and filters below that action.
   - Check for a second navigation title in the running app and remove any duplicate, retaining the bottom-tab labels.

3. **Keep titles and actions out of the clock area.**
   - Check the top spacing on all three boards in Quick view and on the available iPhone simulator.
   - Ensure the phone's status-area spacing is applied once, including the first list header, without an oversized blank gap.
   - Preserve normal scrolling, refreshing and bottom navigation.

## Technical details

- The three boards share `expo/components/Feed.tsx`; it currently puts the title and action side by side. Update that shared layout so the boards stay consistent.
- The feed currently handles iOS top spacing differently from web/Android. Verify native automatic content insets before choosing the adjustment; do not assume the current spacing alone explains the reported clock overlap.
- Review both tab layouts and any navigation headers when checking duplicate titles.
- Rename visible wording in the Stories shelf, video pages and wording helpers, plus any user-facing server/report text found in the wording audit.
- Preserve existing `/shots/` links, operation names and stored identifiers so notifications, shared links and installed apps remain compatible. No database migration is needed for this wording/layout change.

## Checks

- Quick view at the current phone size and a narrower size: each board has one page title, action below it, search below the action, and no clipped text.
- Tap each board action and confirm it still opens the correct posting or registration screen.
- Confirm Stories appears on home, the plus card opens video posting, and an existing sample video still opens with its usual controls.
- Check iPhone status-bar clearance in the simulator if available; clearly report any native-device check that cannot be completed.
- Run the relevant phone checks and existing wording tests, updating expected wording where needed; verify the final app checks are clean.
