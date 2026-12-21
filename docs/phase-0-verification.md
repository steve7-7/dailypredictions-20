# Phase 0 verification — 2026-12-18

## Implemented

- Stats, Past Predictions, and Previous Results use one ordered history pipeline with explicit loading, error, empty, source-coverage, and fallback-diagnostic states.
- Public Supabase prediction reads use `access_level=eq.free`; the mapper rejects rows not explicitly marked `free`. The unused unfiltered client reader was removed.
- Canonical statuses keep pending, void, and unknown rows out of win-rate and ROI denominators. Missing numeric values and timestamps remain unavailable rather than becoming zero or the current time.
- Win rate, profit, stake-aware ROI, sample coverage, market groups, and the flat one-unit Supabase staking assumption are documented at `/methodology`.
- Methodology is registered in the router, metadata, breadcrumbs, HTML sitemap, XML sitemap, and production checks.
- Trailing-slash normalization fixed a real prerender/browser navigation mismatch found by Chromium.

## Local verification

- `corepack pnpm install --frozen-lockfile` — passed.
- `corepack pnpm typecheck` — passed.
- `corepack pnpm test` — 213 tests passed across 30 files.
- Prettier check on changed TypeScript, TSX, JSON, and Markdown files — passed; `git diff --check` — passed.
- A normal `corepack pnpm build` compiled the client but stopped during prerender because every ESPN scoreboard request failed. The build refused to publish an incomplete manifest.
- A subsequent build using the repository's explicit test-only empty ESPN fixture passed: 35 fixed routes prerendered and verified, with zero generated match routes. **This fixture-derived `dist/` is not a release artifact and must not be deployed.**
- `corepack pnpm verify:production` with Chrome/Chromium passed the HTTP checks and ten compiled-app browser scenarios across Stats and History: loading/success, empty primary, total failure, retry recovery, labelled fallback, and defensive premium-row rejection. No hydration exceptions occurred.
- A separate unmocked Chromium run against the local production server returned HTTP 200 for `/stats/` and `/past-predictions/`; both settled into their explicit error states without hydration exceptions. Supabase requests failed with `ERR_CONNECTION_CLOSED`, and the local legacy API returned 500 because its key was not configured. This verifies truthful failure behavior, not successful live-record rendering.

## Still unresolved

- No commit, deployment, or deployed-URL verification has been performed. A release build still needs access to the real ESPN feed, and positive rendering of real provider rows still needs verification in an environment that can reach those providers.
- The earlier Supabase audit found RLS enabled but not forced, with `Allow public read access to predictions` using `qual=true`. Client filtering and defensive mapping do not fix that database policy. No RLS policy, grant, secret, or production data was changed; restrictive policy remediation remains necessary to protect non-free rows from direct unfiltered reads.
- The available Supabase sample is small and lacks verified publication/kickoff/settlement timestamps, separate market/selection fields, scores, tipster identities, and correction history. The UI and methodology do not claim a complete audited archive or reliable long-term profitability.
