import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/delete-account")({
  head: () => ({
    meta: [
      { title: "Delete your account — City Ministers" },
      {
        name: "description",
        content:
          "How to delete your City Ministers account and the posts, videos, messages and profile details that go with it.",
      },
      { property: "og:title", content: "Delete your account — City Ministers" },
      {
        property: "og:description",
        content: "The steps to delete a City Ministers account from the app or the website, and what is removed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeleteAccountPage,
});

const sections: { heading: string; body: string[] }[] = [
  {
    heading: "In the City Ministers app",
    body: [
      "Open the menu at the top right of the home page and choose your account.",
      "Scroll to the bottom, press Delete account, then confirm with Delete my account for good.",
    ],
  },
  {
    heading: "On this website",
    body: [
      "Sign in, open your profile page, and choose Delete account at the bottom of the page.",
      "If you can't sign in, use Forgot password on the sign-in page to set a new password first.",
    ],
  },
  {
    heading: "What is deleted",
    body: [
      "Your account and profile, your ministries, needs and prayers, your videos, free items and their photos, your comments and Amens, the messages you sent, your private contact list, and any church you registered with its photos, videos and events.",
      "Deletion happens right away and can't be undone.",
    ],
  },
  {
    heading: "What may be kept",
    body: [
      "Reports about abuse that you filed, or that were filed about your posts, may be kept without your account details for safety purposes.",
    ],
  },
];

function DeleteAccountPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-ink font-body text-sand antialiased">
      <header className="border-b border-ink-soft bg-ink-soft/70">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-4">
          <Link
            to="/"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-lemon ring-1 ring-mist/20 transition hover:bg-ink-soft"
            aria-label="Back to home"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <h1 className="font-display text-lg font-semibold sm:text-xl">Delete your account</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <p className="text-sm leading-relaxed text-mist/80 sm:text-base">
          You can delete your City Ministers account yourself at any time, from the app or from this website.
        </p>

        <div className="mt-8 flex flex-col gap-7">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-base font-semibold text-sand sm:text-lg">{section.heading}</h2>
              <div className="mt-2 flex flex-col gap-2">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-relaxed text-mist/75 sm:text-base">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/auth"
            className="inline-flex items-center justify-center rounded-full bg-lemon px-6 py-3 text-base font-semibold text-ink transition hover:opacity-90"
          >
            Sign in
          </Link>
          <Link
            to="/privacy"
            className="inline-flex items-center justify-center rounded-full bg-ink-soft px-6 py-3 text-base font-semibold text-sand ring-1 ring-mist/20 transition hover:bg-ink"
          >
            Privacy Policy
          </Link>
        </div>
      </main>
    </div>
  );
}
