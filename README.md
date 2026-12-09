# Astro: Reproduce issue #18827

This is a minimal Astro + Vercel project to reproduce issue [@astrojs/vercel: edge Middleware feature make dynamic endpoints prone to cross-URL leaking of cached content
#18827](https://github.com/withastro/astro/issues/18827)

Visit a publicly-visible (for now) deployment at: https://astro-reproduce-18827-jmurtys-projects.vercel.app/

See the fix pending in PR https://github.com/withastro/astro/pull/18867

## Deploy to Vercel

This project must be deployed to Vercel to reproduce the issue.

```
pnpm install

# Link project to you Vercel account
pnpm vercel link

# Deploy to Vercel as a new project
pnpm vercel --prod

```

## Reproduction

### Overview

This project has a homepage with links to three Astro pages with different caching directives set with `Astro.cache.set()`:

- [/cached-page-a](src/pages/cached-page-a.astro) – page with content "Cached Page A", cached for 10 mins
- [/cached-page-b](src/pages/cached-page-b.astro) – page with content "Cached Page B", cached for 10 mins
- [/uncahced-page](src/pages/uncahced-page.astro) – page with content "Uncached Page", not cached

The project also has [Astro middleware](src/middleware.ts) that does nothing, which is deployed as edge middleware in Vercel due to the `middlewareMode: "edge"` setting in [astro.config.mjs](astro.config.mjs).

### Reproduce issue #18827

Per the cache configuration for this project's pages, we expect this behaviour when you visit the page:

- `/cached-page-a`
  - Page is rendered on first visit and cached as page A in Vercel's CDN
  - Cached page A is returned on subsequent visits
  - Adding a URL search param like `?param=test` causes a new render with that param included in the page content, with that content then also cached

- `/cached-page-b`
  - Page is rendered on first visit and cached as page B in Vercel's CDN
  - Cached page B is returned on subsequent visits
  - Adding a URL search param like `?param=test` causes a new render with that param included in the page content, with that content then also cached

- `/uncached-page`
  - Page is not cached so is rendered fresh on every visit
  - Adding a URL search param like `?param=test` causes a render every time with that param included in the page content.

Due to the overcaching and cross-URL leaking of the `_render` function when
mediated by edge middleware as reported in #18827, this is the behaviour we
observe instead:

1. Visit `/cached-page-a`, page is rendered for first time and cached in CDN
2. Subsequent visits to `/cached-page-a` return CDN cached version
   - NOTE: Vercel CDN cache status is not shown in HTTP response headers like `Age` – see https://github.com/withastro/astro/pull/18844 – so you must check Cache info in the Vercel request logs
3. Visit `/cached-page-a?param=test`, page is not rendered and instead the cached content of page A is returned
   - Expected: page A is re-rendered for search params, then served from cache subsequently
4. Visit `/cached-page-b`, page is not rendered and instead the cached content of page A is returned
   - Expected: page B is rendered on first visit, then served from cache subsequently
5. Visit `/cached-page-b?param=test`, page is not rendered and instead the cached content of page A is returned
   - Expected: page B is re-rendered for search params, then served from cache subsequently
6. Visit `/uncached-page`, page is not rendered and instead the cached content of page A is returned
   - Expected: uncached page is re-rendered every time
7. Visit `/uncached-page?param=test`, page is not rendered and instead the cached content of page A is returned
   - Expected: uncached page is re-rendered every time
8. Return to homepage, page is not rendered and instead the cached content of page A is returned

The problematic caching happens upon first visit to a route with
`Astro.cache.set()` directives or `Cache-Control` response headers that enable
caching by Vercel's CDN. The CDN caches the content during the edge
middleware's `fetch()` call that proxies the underlying `_render` function
through that middleware.

### Bot's proposed fix from #18867

See and deploy this project's branch `bot-factory-fix-18827` to confirm that
the [bot proposed changes for
#18867](https://github.com/withastro/astro/issues/18827#issuecomment-7357461778)
solve the over-caching bug and make this project's example pages behave as
expected.
