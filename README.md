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

`build` creates the client and Node server in `dist/`. The client build prerenders fixed routes and eligible ESPN matches, writes `dist/spa/match-manifest.json`, embeds each match’s real data for hydration, and verifies the deployable HTML, metadata, sitemap, manifest, and social image. Run `verify:production` after a full build to smoke-test generated matches and genuine unknown-ID 404 responses over HTTP, then drive the compiled Stats, History, and prediction-details routes in headless Chrome/Chromium. Deterministic scenarios cover loading, success, empty, error/retry, fallback and free-row rejection, plus generated-card clicks, a manifest-omitted live card, cold shared URLs, snapshot reloads, and unknown, malformed or mismatched match IDs. Cold live URLs must render through the genuine 404 bootstrap rather than an HTTP-200 shell. The browser check requires a local Chrome/Chromium executable; set `CHROME_BIN` when it is not in a standard location. Its intercepted provider responses are test-only and verify client behavior, not live provider availability.

## Current match pages

- The build reads all 22 registered ESPN leagues over ten days without per-league or 48-card display caps, then applies strict eligibility to the collected rows. A generated match must have a numeric ESPN ID, distinct named teams, a valid kickoff and league, and a real decimal price for its displayed pick. Missing source fields are never replaced with demonstration teams, dates, or odds.
- Every eligible row receives `sports-prediction/<id>/index.html` and a clean, path-only canonical. The complete sitemap is written to `dist/spa/sitemap.xml`; only the maintained fixed-route sitemap is refreshed in `public/sitemap.xml`.
- Every valid prediction card links to its own match-details route. IDs in the published manifest use their clean prerendered page and canonical URL. Newer live cards open a `noindex` client details page from the actual clicked record; their league-qualified URLs can also verify a cold shared visit with ESPN. Matching router state or a session snapshot supports reloads, while mismatched records and unverifiable cold IDs remain “Match not found.” Router state and snapshots never make a live page indexable, and unknown static paths still receive the real `404.html` response.
- Builds require access to `site.api.espn.com`. A failed ESPN board fails the build instead of silently publishing a partial manifest. `PRERENDER_MATCH_FIXTURE` is an explicit test-only payload hook for offline verification and must not be set for production builds.
- On-card odds, form, venue, and context expansion remains available independently of the detail link.

## Editorial hubs, guides, calculators and previews

`shared/editorial.ts` is the maintained content collection. The launch contains three league hubs (`/leagues/premier-league`, `/leagues/nfl`, and `/leagues/nba`), eight focused guides under `/betting-guides/:slug`, two calculators, and a reusable original-preview collection under `/match-previews/:slug`. Index pages are available at `/leagues`, `/betting-guides`, `/calculators`, and `/match-previews`; the router, navigation, breadcrumbs, prerender manifest, HTML sitemap, and XML sitemap all use these public routes.

- League hubs filter generated match links by the exact ESPN league path. They retain substantive evergreen analysis when no match is eligible. Standings are a separate ESPN request with loading, error, retry, and empty states; no table is inferred when the feed has no usable rows.
- The odds converter validates decimal, American, and fractional inputs, shows implied probability, and labels fractional approximations. The accumulator calculator accepts two to twelve decimal legs, separates total return from profit, and hides invalid or overflowing results. Neither tool presents market arithmetic as an independent forecast.
- Every preview entry requires a numeric ESPN event ID, verified teams/kickoff/venue, dated market fields, substantive original sections, and linked sources. The template does not invent missing facts, automatically append results, or link generated match data unless that exact event is in the published manifest. Add new entries to `MATCH_PREVIEWS`; their detail route, canonical metadata, sitemap URL, and artifact checks follow the shared collection.
- `scripts/verify-prerender.ts` checks collection counts, unique routes, rendered sections, internal links, preview sources/status notes, route-filtered manifest links, canonical metadata, and sitemap membership. `scripts/verify-production.ts` requests every editorial URL and checks unknown-hub 404 behavior.

For an offline verification build only, set `PRERENDER_MATCH_FIXTURE` to a reviewed ESPN payload JSON file before `corepack pnpm build`, then run `corepack pnpm verify:production`. Never deploy a fixture-derived `dist/`; a release build must use the real ESPN feed.

## Statistics, history, and wording

Stats, Past Predictions, and Previous Results share the same ordered history pipeline and canonical outcome statuses. The public Supabase table query is restricted to `access_level=eq.free`, and the mapper defensively rejects any row not explicitly marked `free`. No unfiltered client reader remains. This application-level safeguard does not replace restrictive database RLS, which must independently prevent direct unfiltered reads of non-free rows. A successful empty table response stays empty; labelled fallbacks are used only after source failures, with earlier diagnostics available for inspection. Win rate uses settled won/lost rows only. ROI requires both profit and a positive stake, displays its sample coverage, and uses a disclosed flat one-unit assumption for settled Supabase rows. Missing values remain unavailable rather than becoming zero, and unsupported tipster comparisons are not manufactured. See `/methodology` for formulas, timestamp meanings, value-edge limitations, and planned ledger work.

Team bars use current ESPN standings and render only when a usable `winPercent` field exists. Loading, error, and empty states are explicit, and no demonstration figures are substituted. Unconfigured prediction, live-score, and accumulator providers return 503 rather than demonstration rows; the accumulator cache is not read without provider configuration. Prediction language describes odds-based analysis and value context, not guaranteed outcomes.

## CI and deployment

`.github/workflows/deploy-pages.yml` runs typechecking, tests, a full build, and the production smoke test on pull requests and pushes to `main`. The read-only `verify` job must succeed before the separately permissioned deployment job can publish to GitHub Pages. Manual dispatches follow the same verification path. To enforce the check before merging, mark the `verify` job as required in the repository’s branch-protection settings.

## SEO routing notes

- Static pages are written as `route/index.html` with route-specific initial content and metadata. Fixed routes live in `shared/seoRoutes.ts`; generated match routes come from the build manifest.
- `404.html` is a visible, `noindex` not-found document with the compiled client bootstrap. Node and static hosts can serve it with a genuine 404 for an ungenerated path. A cold league-qualified URL can then bootstrap the client and render only after ESPN verification; matching router state or a session snapshot supports reloads as described above. There is no catch-all HTTP-200 homepage, and unknown or unverifiable cold IDs still render “Match not found.”
- GitHub Pages is the selected static host; the publish-root `404.html` also supports Netlify’s custom not-found handling. Deployment-specific behavior still needs verification after each release; local build and Express smoke tests are not a substitute for deployed URL inspection.
