// @ts-check
import { defineConfig } from "astro/config";

import vercel from "@astrojs/vercel";
import { cacheVercel } from "@astrojs/vercel/cache";

// https://astro.build/config
export default defineConfig({
  output: "server",

  // https://docs.astro.build/en/guides/integrations-guide/vercel/
  adapter: vercel({
    middlewareMode: "edge",
  }),

  // https://docs.astro.build/en/guides/caching/#configure-caching
  cache: {
    provider: cacheVercel(),
  },
});
