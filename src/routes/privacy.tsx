import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — City Ministers" },
      {
        name: "description",
        content:
          "What City Ministers collects, why, who receives it, how long it is kept, and how to delete your account and data.",
      },
      { property: "og:title", content: "Privacy Policy — City Ministers" },
      {
        property: "og:description",
        content:
          "A plain-language account of the information City Ministers collects and the choices you have.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

const UPDATED = "December 29, 2026";

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "1. Information you give us",
    body: [
      "Account details: your name, email address, password (stored encrypted, never visible to us), and a profile photo if you add one. If you sign in with Google, Google tells us your name, email address and profile picture.",
      "Posts: the title, description, city or ZIP, and any photo or video you attach to a ministry, need, prayer, church page, volunteer project or review.",
      "Messages and meetups: the notes you send other members, and the time and place of meetups you arrange.",
      "Optional profile answers: your spiritual gifts walkthrough answers and any household details you choose to enter.",
    ],
  },
  {
    heading: "2. Location",
    body: [
      "We ask for a city or ZIP code so the map can show what is near you. We never ask for your home street address.",
      "When you pick an exact meetup spot, your browser may ask to share your current location to centre the map. That is optional, and the location is not saved unless you choose that spot.",
    ],
  },
  {
    heading: "3. How we use it",
    body: [
      "To show your posts to neighbors, deliver your messages, send the alerts you opt into, suggest ministries that fit your answers, translate the site into your language, and review abuse reports.",
      "We do not sell your information and we do not share it with advertisers. City Ministers shows no ads.",
    ],
  },
  {
    heading: "4. What other members can see",
    body: [
      "Your display name, profile photo, city or ZIP, and the posts you publish. Posts marked anonymous do not show your name. Your email address is never shown to other members.",
    ],
  },
  {
    heading: "5. Services that help us run the site",
    body: [
      "Hosting, accounts and storage: Lovable hosts the site and stores accounts, posts, messages, photos and videos on our behalf.",
      "Sign-in with Google: if you choose it, Google handles the sign-in and receives the fact that you signed in to City Ministers.",
      "Maps: map images are loaded from OpenFreeMap, built on OpenStreetMap data, and place searches are looked up through Google. These services receive the area or address being looked up and, as with any web request, your device's internet address.",
      "Bible text: verses are loaded from YouVersion, which receives the passage being requested.",
      "Translation, ministry suggestions and read-aloud: the text involved is sent to an AI service through Lovable to produce the result.",
      "Email: account and notification emails are sent through our email delivery provider, which receives your email address and the message.",
      "Fonts: the site's typefaces are loaded from Google Fonts, which receives your device's internet address when the page loads.",
    ],
  },
  {
    heading: "6. Visit statistics",
    body: [
      "We use Lovable's visitor analytics. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. Lovable collects this data for us; Lovable's privacy policy at lovable.dev/privacy explains how it handles it.",
      "It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.",
      "We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal.",
      "We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.",
    ],
  },
  {
    heading: "7. Cookies and storage on your device",
    body: [
      "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
      "When you sign in, your browser stores what is needed to keep you signed in. Your browser also remembers your chosen language and whether you have already seen today's verse.",
    ],
  },
  {
    heading: "8. How long we keep it",
    body: [
      "We keep your account, posts and messages until you delete them or delete your account. Some records tied to abuse reports may be kept for safety purposes.",
    ],
  },
  {
    heading: "9. Your choices",
    body: [
      "You can edit or delete your posts at any time, change what your profile shows, and delete your account from your profile page. Deleting your account removes your posts, saved items, messages you sent and profile details.",
      "To ask for a copy of your information or a correction, use the Contact page.",
    ],
  },
  {
    heading: "10. Children",
    body: [
      "City Ministers is for adults 18 and older. We do not knowingly collect information from children.",
    ],
  },
  {
    heading: "11. Changes and questions",
    body: [
      "If this policy changes in a meaningful way, we will update the date at the top of this page. Use the Contact page in the menu and we will answer you directly.",
    ],
  },
];

function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col bg-ink font-body text-sand antialiased">
      <header className="border-b border-ink-soft bg-ink-soft/70">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-4">
          <Link
            to="/"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-lemon ring-1 ring-mist/20 transition hover:bg-ink-soft"
            aria-label={t("Back to home")}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <h1 className="font-display text-lg font-semibold sm:text-xl">{t("Privacy Policy")}</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <p className="text-sm text-mist/70 sm:text-base">
          {t("Last updated")}: {UPDATED}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-mist/80 sm:text-base">
          {t(
            "This page explains what City Ministers collects, why, and the choices you have. It applies to cityministers.com.",
          )}
        </p>

        <div className="mt-8 flex flex-col gap-7">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-base font-semibold text-sand sm:text-lg">
                {t(section.heading)}
              </h2>
              <div className="mt-2 flex flex-col gap-2">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-relaxed text-mist/75 sm:text-base">
                    {t(paragraph)}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="https://lovable.dev/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-ink-soft px-6 py-3 text-base font-semibold text-sand ring-1 ring-mist/20 transition hover:bg-ink"
          >
            {t("Lovable's privacy policy")}
          </a>
          <Link
            to="/terms"
            className="inline-flex items-center justify-center rounded-full bg-ink-soft px-6 py-3 text-base font-semibold text-sand ring-1 ring-mist/20 transition hover:bg-ink"
          >
            {t("User Agreement")}
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center rounded-full bg-lemon px-6 py-3 text-base font-semibold text-ink transition hover:opacity-90"
          >
            {t("Contact us")}
          </Link>
        </div>
      </main>
    </div>
  );
}
