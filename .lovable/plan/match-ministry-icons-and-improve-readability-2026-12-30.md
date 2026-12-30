# Match ministry icons and improve readability

## What will change

1. **Use the website’s actual ministry icons.** Replace the app’s approximate platform symbols with the corresponding Lucide icons for all 30 ministry types. Coffee Chat keeps its coffee cup; Community Service uses the hand-and-heart; Fishing or Camping uses the fish; Feed Chickens uses the bird. Preserve each ministry’s existing jewel color and square icon container.
2. **Make ministry choices larger.** Increase the home ministry icon containers from 56 to 72 pixels, with 36-pixel icons. Increase ministry names from 17 to 22 pixels and taglines from 15 to 17 pixels. Give each entire row a minimum height of 96 pixels, growing naturally when text wraps.
3. **Keep icons consistent when opening a ministry.** Use the same matched icon on its detail page. Enlarge the newest-ministry buttons and their text without confusing their general post-type badge with the 30 ministry-type icons.
4. **Support older readers.** Allow phone text-size settings to enlarge labels, keep names fully visible, and let rows grow instead of shrinking or cutting off text. Keep the whole row tappable and retain comfortable spacing.

## Confirmed current state

- The website defines 30 distinct ministry icons in `src/data/ministries.ts`.
- The app’s `expo/lib/ways.ts` maps the same identifiers to platform symbols, but several differ from the website: Community Service, Fishing or Camping, Feed Chickens, and other entries.
- `WayBadge` uses these approximate symbols on the home list and ministry detail page.
- The home ministry rows currently have 56-pixel icon containers, 17-pixel names, 15-pixel taglines, and a 76-pixel minimum height.
- The newest-post buttons use a shared Ministries badge rather than a ministry-specific icon. Keep general category badges distinct from ministry-type identity.

## Technical details

- Use the native Lucide package with the existing `react-native-svg` dependency to render the same icon shapes on iPhone, Android, and Quick view.
- Keep the mapping keyed by the existing ministry identifiers. Check coverage against all 30 website entries, so none silently receives a generic icon.
- Change presentation only; preserve content, navigation, map behavior, and the website.
- Do not add account or posting functionality during this correction. Sign-in and posting remain queued next.

## Verification

- Check all 30 icon mappings against the website, including the previously mismatched examples.
- Check the home list and ministry detail page in Quick view at the current phone width and a narrower phone width.
- Check long names and enlarged text for wrapping, readability, and complete tap targets.
- Run the relevant type checks. Check on the iPhone simulator before claiming native-device results; Quick view alone is not an iPhone test.
