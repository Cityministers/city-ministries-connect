# City Ministers roadmap

## Homepage section controls and searchable lists
- [x] Home Stories, Community events, Free and People offering to serve rows have View, search and a round plus; existing order, cards and map are unchanged.
- [x] Full Events, Free, Stories and People pages use the existing cards, debounced search, filters, loading/empty/retry states and Load more.
- [x] The four list operations accept optional search and cursor fields; older callers remain valid and the generated app contract is current.
- [ ] Real iPhone and Android checks of the new full-list pages (Quick view and local API checks only).


- [x] Refine the Spiritual Gifts questions with compact dark layout and consolidated voice controls

- [x] Add an optional spiritual-gift invitation page without changing the main flow

- [x] Darken Post a Need / View Needs buttons to slate grey and unify header background
- [x] New homepage describing the site, map moved to /map, global footer, first-time profile setup at /welcome
- [x] Homepage ministry icon preview and simplified Start/Create Account header actions
- [x] Add Hausa to the language menu
- [x] Church moderator role: church creator assigns moderators from the members list; approved prayers appear on the wall and map; moderators and pastors can hide or delete posted prayers
- [x] Add Create Post, Ministries, and Needs controls above both maps
- [x] Standardize ministry, need, and prayer action buttons across the site using the map color scheme, especially church pages
- [x] Church pages: enlarge and lighten small text
- [x] Keep post-follow on ministry and need posts; move person-follow to each member's profile page
- [x] Let need owners confirm a met need, send optional personal thank-yous to people in its conversations, and reopen it later
- [x] Add neighborhood video pins and a short-video feed with member uploads and admin approval

## Open
- Admin stats page: DONE — "Site activity" tab in Review Center with counts and latest-activity feed.
- [x] Restore the Needs map to the full width and height of the main map; keep its controls and list intact.
- [x] Match the Needs map to the Ministries/Prayers map size exactly (60% of screen, at least 320px); no larger, no smaller.

- [ ] Spiritual Rant: product/UX/safety/technical plan discussion (planning only, no build)

## iPhone app (approved plan Dec 29 2026)
- [x] Match all 30 ministry icons to the website and enlarge ministry rows and text for older readers.
- [x] Website: free map in place of Google Maps on all three maps, no zoom buttons
- [x] Website: hide Spiritual Rant (menu, homepage, page redirects home)
- [x] Website: privacy policy page linked from footer and sign-up
- [x] App shares the website's accounts and content (owner's decision); app can read ministries, needs, prayers and churches
- [x] App: four tabs (Ministries, Needs, Prayers, Churches) with post and church pages, cathedral glow look
- [x] App: home screen (headline, View Ministry Map / View Needs, newest ministries, the 30 ways to minister with their icons and theology pages) and a Map tab (dark city map with pins per layer, list below)
- [x] App (queued next by the owner, Dec 29): sign-in and posting — the two items below; add Post a Prayer / Start Ministering / Post a Need buttons to the home screen once posting exists; add the active-only filter to the app's ministries list before sign-in lands
- [x] App: sign-in and create account with email and Google, forgot password, name/place step
- [ ] App: Sign in with Apple — waits on the owner: needs her own Apple Developer credentials saved under Users → Sign in methods → Apple; then add the button (Apple requires it next to Google) and the Disconnect Apple step on account deletion
- [x] App: create ministry / need / prayer posts, edit and delete own posts; search with filters on Churches, Needs, Prayers
- [x] App: report a post (hidden at once, filed in the Review Center)
- [x] App: block a member from one of their posts (posts hidden, no messages or notices either way), Blocked members list in the menu with Unblock
- [x] App: account page with delete account, terms agreement at sign-up, Terms and Privacy links
- [ ] App: look up the "My motivation" passage text from the reference (members type it for now)
- [ ] App: check sign-in and posting on the iPhone simulator; Google sign-in needs a real phone build
- [ ] Publish the website so installed phones can reach sign-in, posting and search
- [ ] App: Android map (needs a Google Maps key; Android shows the list with a note until then)
- [x] App: church prayer walls
- [ ] App: its own icon in place of the placeholder
- [ ] Website: once the app is live, turn the site into a page that points to the app plus the admin CMS sign-in (owner's plan; do not start until the owner says so)
- [ ] App: Apple checklist and store listing

## Dec 30 2026
- [x] People carousel privacy review: serve profile photos through authenticated ministry-based links, without account identifiers in the address.
- [x] Access review follow-up: volunteer storage photos use entry-based addresses without member identifiers.
- [x] Babysit ministry: owner's safety caution on the website popup and the app's ministry page
- [x] Security: volunteer list, volunteer RSVPs, post comments and page wording no longer readable in full by anyone (1 grouped issue)
- [ ] Publish the website so the live volunteer page shows its list again (the live site still reads the list the old way); waits on the owner
- [ ] Not checked: saving page wording in the CMS as an admin after the access tightening
- [x] App: fresco opening page, then the "Ministry happens on your street" page, then Create account
- [x] App: separate church sign-up (account first, then the church's details) and a Register a church button on Churches
- [x] App: the church edits its details and adds or deletes its photos and videos from the app
- [ ] App: the church chooses its map icon from the app (website only for now)
- [ ] Not checked: a member reporting someone else's post end to end (needs two members)
- [x] App: menu at the top right of home (account, Notifications, About, Contact, Report a problem, Privacy, Terms), bell with a dot for new notices, smaller City Ministers title
- [ ] App: notices about messages, meetups, volunteering and church boards show in the bell list but open nothing, because the app has no pages for them yet
- [ ] App: push notifications to the phone (the bell only updates while the app is open)
- [ ] Website: the Contact page's form does not send its message anywhere; the app's Contact files into the Review Center
- [ ] Website: no Block button or Blocked members list yet, and its own map and lists still show a blocked member's posts (blocks made in the app do stop messages, meetups and notices there)
- [ ] Not checked: a blocked member trying to message or send a meetup on the website (needs two members)

## Church profiles in the app (Dec 30 2026)
- [x] App church page: photos and videos above the name, Request to join (cancel, leave), Ministry Board, join requests page for the church
- [x] App church page: Free section — things given away at no cost; the church and its accepted members add items, the giver marks them taken, the church removes them, anyone can report or block
- [x] The church chooses, separately, whether its Ministry Board and its Free section are open to everyone or only to members (switches on its own page in the app)
- [ ] Not checked: a church video playing on an iPhone (no church has uploaded one yet; it opens in the phone's own player)
- [x] App: photos on free items
- [ ] App: ask a giver about an item from the app (members write pick-up details in the item for now)
- [ ] Website: church page has no Free section, no switches for the two settings, and members can't see a members-only board there

## Free box on the app's home page (Dec 30 2026)
- [x] Home: Free box (swipeable photos of free items) with Post free item below it, in place of View Ministry Map and View Needs
- [x] Any member with a confirmed email posts a free item with an optional photo; church items keep their church's public or members-only choice
- [ ] Not checked: choosing a photo on an iPhone (needs a new build of the app; Quick view only so far)
- [ ] App: take a photo with the camera for a free item (library only for now); choose one of your churches when posting from home
- [ ] Website: free items do not appear anywhere on the website yet
- [x] Community free board (home) shows only members' own items; a church's Free board lists an item only after the church approves it (giver can withdraw; church approves or declines; both get a notice)
- [x] Church moderators approve free items
- [ ] Not checked: free item approval on an iPhone

## People, messages and friends in the app (Dec 30 2026)
- [x] Donate button in the menu and at the bottom of home; not active yet (says "Donations are coming soon") — waits on the owner's choice of how people give and on Apple's rules for Venmo / Cash App
- [x] A person's page: Contact, Amen (with a count), Follow, Add friend, Share; every featured person opens their page; "Message this member" on a ministry post
- [x] Messages page (conversations, replies) and Friends page (accept, decline, cancel, remove) in the menu; message and friend notices open them
- [x] A block ends friendship, requests, follows and Amens between two members and stops new ones
- [ ] App: following a person does nothing yet beyond showing "Following" (no notice when they post)
- [ ] App: Contact / Amen / Follow / Add friend for people who posted a need or a prayer, and for members with no active ministry (a person is reached through a ministry they offer)
- [ ] App: meetup requests inside a conversation (website only)
- [ ] Share sends words and the website address; there is no public page for one person to link to
- [ ] Not checked: these buttons, the keyboard on the conversation page and the share sheet on an iPhone; two real members befriending each other end to end
- [ ] Website: no Amen or friend buttons

## Community events (Dec 30 2026)
- [x] Home event carousel, four samples and Post button
- [x] Personal church approval in CMS and protected event posting/editing/canceling
- [x] Event tests and Quick view checks (phone and tablet); native-device checks not performed

## Home search review follow-up
- [x] Open a selected person or community free item independently of the home shelf limits, retaining active-only visibility and blocking.
- [x] Verify selected detail reads and taken-item navigation in Quick view (free-item check uses a test fixture).

## Splash ministry cards
- [x] Restore visible button containers for Ways to minister and open each existing explanation, returning to the same splash list.
- [x] Check opening, returning, and continuing at phone and tablet sizes in Quick view; native devices not checked.

## Home map (Dec 30 2026)
- [x] Home: People offering to serve below Free; a map above Create a post that opens on Portland, OR and moves to a typed ZIP code, city, or city and country
- [ ] Not checked: the home map on an iPhone (moving to a typed place, and scrolling the page past the map)
- [ ] The home map shows the newest 200 posts of each kind worldwide, not every post in the place on screen

## Event buttons and media (Dec 30 2026)
- [x] Event cards: hosting church's picture, Amen, Comments and Message buttons; event page: Message the church, Amen, Comment, Share, comments list
- [x] Events hold up to 8 photos and videos (2 videos, 50 MB each), added by the hosting church after publishing or from the event's page
- [x] Reporting a comment hides it; its writer or the hosting church can remove it
- [ ] Not checked: one member messaging another church's event, and reporting someone else's comment (needs two members); choosing and sending a video on an iPhone
- [ ] iPhone: the photo permission wording now mentions event photos and videos, which needs a new build of the app
- [ ] App: blocking a member straight from their comment (report hides the comment; blocking works from their posts)
- [ ] App: reporting an event itself; event videos open in the phone's own player rather than playing in place
- [ ] Website: events, their comments and Amens do not appear on the website
- [x] App: private contact list from the account page (photo, profession, gifts, notes, search, text an invite, share a contact)

## Church board in the app and moderators (Jan 1 2027)
- [x] App: Church board page (posts and prayers waiting, already on the board, join requests, members, choose moderators) and a Prayer wall on the church's page with Post a prayer here
- [x] Moderators help run the board: posts, prayers, free items and join requests; choosing moderators and removing members stays with the church
- [x] Moderators of an approved church post, edit and cancel its community events (owner's answer, Jan 1 2027)
- [ ] App: ask to list your ministry or need on a church's board (website only for now, so "Posts waiting" fills from the website)
- [ ] Website: moderators can still only look after prayers there; the Church board page on the website stays for the church itself
- [ ] App: a notice to moderators when something new waits (only the church itself is told today)
- [ ] Not checked: the Church board and prayer wall on an iPhone

## Launch queue: TestFlight, then live on iOS and Android (asked Jan 1 2027, launch about a week later)
- [x] Step 1: account page lists the member's own videos and free items with Open, Mark as taken and Delete
- [x] Step 2: church moderators remove items from their church's Free board
- [x] Step 3: the church edits its details and its photos and videos from the app
- [x] Step 4: privacy address in the App Store listing, padded Android icon, public "Delete your account" page at /delete-account for Google Play; deleting an account now removes the member's videos, follows and ministry alerts too
- [ ] Step 5: turn the samples off before going live (one switch, `SHOW_SAMPLES` in expo/lib/samples.ts; kept on for TestFlight testing) — waits on the owner saying testing is done; not checked: the home page with samples off
- [ ] Step 6: publish the website, then upload to TestFlight and Google Play — the owner's buttons
- [ ] Android: no map yet (needs a Google Maps key); the Google Play description mentions a map
- [ ] App Store needs a support address; the website's Contact form does not send its message anywhere yet
- [ ] Sign in with Apple is required beside Google sign-in for the App Store (waits on the owner's Apple credentials, see above)
- [ ] Not checked on a phone: the new account-page rows, church Edit details and Photos & videos (Quick view only); choosing a photo or video for a church on an iPhone

## Safety, hearts and Home Church (Jan 2 2027)
- [x] Free items need a photo; Give anonymously hides the giver on the item, its comments and its conversation
- [x] Photos (free items, events, church pages, website profile pictures) and video stills (shots, event and church videos) are checked for nudity and violence before they show
- [x] Post pages show the poster's picture and name (the map pin card is icon, title, Open only since Jan 2); Message button with one-tap "Still available?" on ministries and needs; faces and names open profiles
- [x] Agree in a conversation (free item or ministry), then only that person leaves 1 to 5 hearts once; hearts under the picture on the profile
- [x] Home Church in the menu; app logo and home button in the header
- [ ] Profiles exist only for members with an active ministry: a giver or commenter without one has no page to open and nowhere to show their hearts
- [ ] Not checked: a picture with real nudity or violence being refused (only clean pictures and a non-picture were tried); event comments (no real event exists yet); video stills on an iPhone (needs a new build of the app)
- [ ] Website profile pictures are checked when saved through the site's own form only
- [ ] App: no profile picture upload yet (website only)


## Stories and board headings (Jan 2 2027)
- [x] Rename visible Shots wording to Stories, preserving existing video links and controls.
- [x] Put board actions below a single title and clear the phone clock on Churches, Needs and Prayers.
- [x] Check Quick view at 402/320, all three boards on the iPhone simulator, and phone code/tests.


## Map card, prayer responses, church Members and Free (Jan 2 2027)
- [x] Map pin card back to icon, title, Open; poster and message buttons stay on the page that opens
- [x] Prayers: Praying (website's like count), Comment, Share and Message ("I'm praying for you.") on the page; Praying and Message on list cards; no Message on a prayer posted without a name
- [x] Church page: Members row (everyone who chose it as Home Church, signed-in only, blocked left out) and Free items as a picture carousel with the gold plus
- [ ] Not checked: sending a prayer message to a real member; member pictures in the Members row (the test member had none); iPhone/Android device
- [ ] Publish the website so installed apps reach these (still waiting on Joseph's yes about the Free-item photo requirement for TestFlight 1.0)


## Plus on View pages and "Who can see this?" (Jan 2 2027)
- [x] Round plus on Community events, Free, People offering to serve, Stories and the Map page
- [x] Every new ministry, need, prayer and free item asks Public / My church only / Only on my profile; events ask too
- [x] Church only = Home Church (church, accepted members, members who chose it); profile only shows on the person's page under "On this profile"
- [x] Any member can add an event to their own profile only; listed and deletable under "Your events" on their page
- [ ] Not checked: a church-only post seen by a second member of the same church (the test member had no Home Church); iPhone/Android device
- [ ] Profile-only posts and personal events have no page of their own yet (no Amen, Comment or Report on them; the profile's Message and Report cover them); personal events carry no photos
- [ ] Publish the website so installed apps reach these
