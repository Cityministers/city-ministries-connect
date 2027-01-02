# Opening pages and Home Church

## What I found

- **Home Church can't connect on your phone because the live website is behind.** The app on a phone talks to the published website, and that site answers "not found" for every Home Church request (six failed attempts in the last hour). The Home Church feature was built after the last publish. In the preview it works; the database allows the save and no member has a home church saved yet.
- **The blank box** is the placeholder shown while your home church is being read. When that read fails, it never goes away.
- Eight churches are listed today, seven of them in Portland, so most new members will not find theirs.

## Changes

### 1. "Ways to minister" title
Smaller title that always stays on one line (about 28 instead of 36, shrinking a little further on narrow phones).

### 2. Third opening page, dark with white letters
- The wall becomes deep ink instead of bright ochre; the foot-washing painting stays, dimmed so it sits behind the words.
- Headline and paragraph in white.
- **Create account** becomes the gold button; **Register a church** a white outline; **Sign in** and **Look around first** in white.
- Pages one and two keep their ochre look.

### 3. Home Church page
Shown once, right after a new member gives their name and place, and still reachable from the menu and the home button.

```text
Home Church
Connect the church you belong to…

[ search: Church name, city or ZIP ]
Example:  [church icon]  Grace Community Church
                         Portland, OR 97209

Can't find your church?
[ Register your church ]

Invite your church's leaders
"Hi, I'm using City Ministers … would you register
our church? https://cityministers.com"
[ Copy ]  [ Email ]  [ Text message ]

Skip for now
```

- **Example row** with the real church icon replaces the blank box, clearly marked as an example and not tappable. It disappears once you type.
- **Register your church** is always visible, not only after an empty search.
- **Invite** message is ready to send. Copy puts it on the clipboard; Email and Text message open the phone's own app with the words already typed. The app sends nothing itself.
- **Skip for now** appears in the after-sign-up step and goes on to where the member was heading. From the menu the page keeps its normal back button.
- If your home church can't be read, the page shows a short message with **Try again** instead of an empty box. A failed save says why (church no longer listed, or connection).

### 4. Test and publish
- Try the whole path in the preview with a temporary member: sign up, land on Home Church, search, choose, home button opens the church, remove, skip. Check at two phone sizes, then remove the test member.
- Publish the website so phones can reach Home Church. Then repeat the connect test against the live site.

## Good to know before approving

- Publishing also makes a photo required for Free items on the live site. The TestFlight build 1.0 your testers have will no longer be able to post a Free item until they get the next build.
- The Copy button needs a new app build before it works on an installed iPhone; Email and Text message work without one.
- The invite link points to cityministers.com. Tell me if leaders should land somewhere else.

## Technical details

- `expo/components/Splash.tsx`: title size with `numberOfLines={1}` and `adjustsFontSizeToFit`; "about" page gets a dark overlay over the plaster, light status bar, white text, gold primary button. New theme values only if the existing ones don't cover it.
- `expo/app/home-church.tsx`: example row (`KindBadge kind="churches" iconId="chapel"`), register block, invite block, `first` param with Skip. Invite words in a new `expo/lib/church-invite.ts` beside `contact-share.ts` (`mailto:` and `sms:` links), with a small test.
- `expo/lib/home-church.ts`: expose a `failed` state and pass the server's message back from `choose`.
- `expo/app/welcome.tsx`: a member who was not onboarded goes to `/home-church?first=1&next=…` after saving; existing members editing details go where they did before.
- `expo-clipboard` added with `bunx expo install` (native module).
- No database or API change.
