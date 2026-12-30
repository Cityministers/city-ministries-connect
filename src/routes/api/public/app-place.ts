import { createFileRoute } from "@tanstack/react-router";

import { FoundPlace, PlaceInput, splitPlace } from "@/lib/api-schemas/app-place";
import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-place")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "findPlace",
        public: true,
        input: PlaceInput,
        output: FoundPlace,
        handler: async ({ input, userId }) => {
          const { countryOptions } = await import("@/lib/country");
          const { geocodeQuery } = await import("@/lib/geocode.server");
          const typed = splitPlace(input.q, countryOptions);
          // Visitors are looked up on the free services only; the paid one is kept for signed-in members.
          const opts = { paid: userId !== null };
          const found = await geocodeQuery(typed.query, typed.country, opts);
          // "Atlanta, Georgia" names a state, not the country: when the country finds nothing, try the whole line.
          const place =
            found ??
            (typed.named && typed.country !== "US"
              ? await geocodeQuery(input.q, "US", opts)
              : null);
          return { place };
        },
      }),
    ),
  },
});
