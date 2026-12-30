# Make Sample Free Item Images Open Their Detail Page

## What will change
- Every sample picture in the home page's **Free** carousel will become tappable, just like real free items already are.
- Tapping any sample picture will open the same **Free item** detail page used for real items, showing:
  - The full-width photo
  - The item's title and a short sample description
  - Who is offering it and their neighborhood/city (clearly marked as a sample item for testing)
  - The "Free — nobody should ask you for money." notice
  - The **Report this item** and **Block this member** links (which show a brief note that they only run on real items, matching how sample events behave)
- Once you can open and inspect a free item page, we can adjust the layout and buttons to match what you want.

## Technical details
- Move the six sample free items (`sample-coat`, `sample-chair`, `sample-food`, `sample-bike`, `sample-books`, `sample-lamp`) from `expo/components/FreeShelf.tsx` into `expo/lib/free.ts` with sample titles, descriptions, giver names, and Portland-area places, plus a helper to look up a sample by `id`.
- Update `SampleCard` in `expo/components/FreeShelf.tsx` to wrap the image in a `Pressable` that navigates to `/free-item/[id]`, and allow `FreePhoto` to render either a remote `url` or a bundled `source`.
- Update `expo/app/free-item/[id].tsx` (and `useFreeItems` when a sample ID is passed) so sample IDs resolve locally without hitting the server, rendering the exact same detail screen layout with a sample notice and toast feedback on Report/Block.
- Verify in Quick view at phone size that tapping a sample Free image opens its detail page and returning goes back to the home page.