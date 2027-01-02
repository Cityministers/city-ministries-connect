import { z } from "zod/v4";

import { Shot } from "./app-shots";

/** One of the member's own shots, as their account page lists it. */
export const MyShot = Shot.extend({
  /** pending (waiting for approval), approved (showing) or hidden (taken down after review). */
  state: z.string(),
});

/** One of the member's own free items that is still listed or still waiting for a church. */
export const MyFreeItem = z.object({
  id: z.uuid(),
  title: z.string(),
  photoUrl: z.string().nullable(),
  /** active (showing) or pending (waiting for the church's approval). */
  state: z.string(),
  /** The church whose Free board it sits on; null on the community board. */
  church: z.object({ id: z.uuid(), name: z.string() }).nullable(),
});

export const MyUploads = z.object({ shots: z.array(MyShot), freeItems: z.array(MyFreeItem) });

/** How many of each the account page lists. */
export const MY_UPLOAD_LIMIT = 100;
