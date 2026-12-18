# ScorePredicted

## Development and verification

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm verify:production
```

`build` creates the client and Node server in `dist/`. The client build prerenders fixed routes and eligible ESPN matches, writes `dist/spa/match-manifest.json`, embeds each match’s real data for hydration, and verifies the deployable HTML, metadata, sitemap, manifest, and social image. Run `verify:production` after a full build to smoke-test generated matches and genuine unknown-ID 404 responses over HTTP.

## Current match pages

- The build reads all 22 registered ESPN leagues over ten days without per-league or 48-card display caps, then applies strict eligibility to the collected rows. A generated match must have a numeric ESPN ID, distinct named teams, a valid kickoff and league, and a real decimal price for its displayed pick. Missing source fields are never replaced with demonstration teams, dates, or odds.
- Every eligible row receives `sports-prediction/<id>/index.html` and a clean, path-only canonical. The complete sitemap is written to `dist/spa/sitemap.xml`; only the maintained fixed-route sitemap is refreshed in `public/sitemap.xml`.
- Prediction-card detail links render only when their ID exists in the published manifest. Router state and session snapshots cannot make an ungenerated URL indexable. Unknown or stale IDs receive the real `404.html` response rather than a catch-all match shell.
- Builds require access to `site.api.espn.com`. A failed ESPN board fails the build instead of silently publishing a partial manifest. `PRERENDER_MATCH_FIXTURE` is an explicit test-only payload hook for offline verification and must not be set for production builds.
- On-card odds, form, venue, and context expansion remains available independently of the detail link.

## Editorial hubs, guides, calculators and previews

`shared/editorial.ts` is the maintained content collection. The launch contains three league hubs (`/leagues/premier-league`, `/leagues/nfl`, and `/leagues/nba`), eight focused guides under `/betting-guides/:slug`, two calculators, and a reusable original-preview collection under `/match-previews/:slug`. Index pages are available at `/leagues`, `/betting-guides`, `/calculators`, and `/match-previews`; the router, navigation, breadcrumbs, prerender manifest, HTML sitemap, and XML sitemap all use these public routes.

- League hubs filter generated match links by the exact ESPN league path. They retain substantive evergreen analysis when no match is eligible. Standings are a separate ESPN request with loading, error, retry, and empty states; no table is inferred when the feed has no usable rows.
- The odds converter validates decimal, American, and fractional inputs, shows implied probability, and labels fractional approximations. The accumulator calculator accepts two to twelve decimal legs, separates total return from profit, and hides invalid or overflowing results. Neither tool presents market arithmetic as an independent forecast.
- Every preview entry requires a numeric ESPN event ID, verified teams/kickoff/venue, dated market fields, substantive original sections, and linked sources. The template does not invent missing facts, automatically append results, or link generated match data unless that exact event is in the published manifest. Add new entries to `MATCH_PREVIEWS`; their detail route, canonical metadata, sitemap URL, and artifact checks follow the shared collection.
- `scripts/verify-prerender.ts` checks collection counts, unique routes, rendered sections, internal links, preview sources/status notes, route-filtered manifest links, canonical metadata, and sitemap membership. `scripts/verify-production.ts` requests every editorial URL and checks unknown-hub 404 behavior.

For an offline verification build only, set `PRERENDER_MATCH_FIXTURE` to a reviewed ESPN payload JSON file before `corepack pnpm build`, then run `corepack pnpm verify:production`. Never deploy a fixture-derived `dist/`; a release build must use the real ESPN feed.

## Statistics and wording

Tipster charts use validated rows from `/api/performance-stats`; they are aggregate comparisons, not invented daily trends. Team bars use current ESPN standings and render only when a usable `winPercent` field exists. Loading, error, and empty states are explicit, and no demonstration figures are substituted. Prediction language describes odds-based analysis and value context, not guaranteed outcomes.

## CI and deployment

`.github/workflows/deploy-pages.yml` runs typechecking, tests, a full build, and the production smoke test on pull requests and pushes to `main`. The read-only `verify` job must succeed before the separately permissioned deployment job can publish to GitHub Pages. Manual dispatches follow the same verification path. To enforce the check before merging, mark the `verify` job as required in the repository’s branch-protection settings.

## SEO routing notes

- Static pages are written as `route/index.html` with route-specific initial content and metadata. Fixed routes live in `shared/seoRoutes.ts`; generated match routes come from the build manifest.
- `404.html` is a visible, `noindex` not-found document. Node and GitHub Pages do not use a catch-all homepage or dynamic-match shell, so unknown paths receive a genuine 404.
- GitHub Pages is the selected static host. Deployment-specific behavior still needs verification after each release; local build and Express smoke tests are not a substitute for deployed URL inspection.
