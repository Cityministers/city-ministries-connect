import { z } from "zod/v4";

/** One way to minister, as the phone app's home screen lists it. */
export const AppWay = z.object({
  id: z.string(),
  label: z.string(),
  tagline: z.string(),
  /** The website's jewel tone name for this ministry type (rose, blue, cyan, ...). */
  tone: z.string(),
  reflection: z.array(z.string()),
  scriptures: z.array(z.object({ reference: z.string(), text: z.string() })),
  /** The owner's safety note for this ministry type; empty for most. */
  caution: z.array(z.string()).default([]),
});

export const AppHome = z.object({
  headline: z.string(),
  tagline: z.string(),
  ways: z.array(AppWay),
  /** The website's Terms and Privacy Policy pages, for the sign-up screen and the account page. */
  termsUrl: z.string().default(""),
  privacyUrl: z.string().default(""),
  /** Where an emailed link lands: the website itself, and its page for choosing a new password. */
  siteUrl: z.string().default(""),
  resetPasswordUrl: z.string().default(""),
  /** The website's About Us wording, as the owner edits it in the CMS. */
  about: z
    .object({ heading: z.string(), intro: z.string(), mission: z.string(), vision: z.string() })
    .optional(),
});
