import { createFileRoute } from "@tanstack/react-router";

import { ministries, ministryCautions, ministryReflections, ministryScriptures } from "@/data/ministries";
import { AppHome } from "@/lib/api-schemas/app-home";
import { apiGet, apiHandlers } from "@/lib/api-route";

const HEADLINE = "Ministry happens on your street.";
const TAGLINE =
  "City Ministers is a neighborhood map of everyday ministry opportunities. People post their spiritual or practical gifts to share, or the needs they carry, then message each other directly to share the love of Christ — no committee, no building, just neighbors.";

export const Route = createFileRoute("/api/public/app-home")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHome",
        public: true,
        output: AppHome,
        handler: async ({ supabase, request }) => {
          const site = (process.env["LOVABLE_SITE_URL"] || new URL(request.url).origin).replace(/\/$/, "");
          // The owner's wording from the CMS wins over the built-in line.
          const { data } = await supabase.from("site_content").select("key, value").eq("key", "home.tagline");
          const custom = data?.[0]?.value?.trim();
          return {
            headline: HEADLINE,
            tagline: custom || TAGLINE,
            termsUrl: `${site}/terms`,
            privacyUrl: `${site}/privacy`,
            siteUrl: site,
            resetPasswordUrl: `${site}/reset-password`,
            ways: ministries.map((m) => ({
              id: m.id,
              label: m.label,
              tagline: m.tagline ?? "",
              tone: m.tone,
              reflection: ministryReflections[m.id] ?? [],
              caution: ministryCautions[m.id] ?? [],
              scriptures: (ministryScriptures[m.id] ?? []).map((s) => ({ reference: s.reference, text: s.text })),
            })),
          };
        },
      }),
    ),
  },
});
