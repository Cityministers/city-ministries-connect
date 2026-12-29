// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

import { apiContractPlugin } from "./scripts/api-contract";

export default defineConfig({
  vite: {
    // Regenerates the phone app's typed client whenever a route under src/routes/api/public changes.
    plugins: [apiContractPlugin()],
    // CountrySelect is loaded only on some routes. Prebundle its country data at
    // startup so entering those routes cannot trigger a late dependency
    // re-optimization while React is mounted (stale React modules break hooks).
    optimizeDeps: { include: ["world-countries", "@youversion/platform-react-ui", "@youversion/platform-react-hooks"] },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
