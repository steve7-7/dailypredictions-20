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

`build` creates the client and Node server in `dist/`. The client build prerenders the routes in `shared/seoRoutes.ts`, generates `public/sitemap.xml`, and verifies the deployable HTML, metadata, sitemap, and social image. Run `verify:production` after a full build to smoke-test the built Express server over HTTP.

## CI and deployment

`.github/workflows/deploy-pages.yml` runs typechecking, tests, a full build, and the production smoke test on pull requests and pushes to `main`. The read-only `verify` job must succeed before the separately permissioned deployment job can publish to GitHub Pages. Manual dispatches follow the same verification path. To enforce the check before merging, mark the `verify` job as required in the repository’s branch-protection settings.

## SEO routing notes

- Static pages are written as `route/index.html` with route-specific initial content and metadata. The sitemap is generated from the same route manifest; edit the manifest rather than the XML directly.
- `404.html` is a visible, `noindex` not-found document. Node, Netlify, and GitHub Pages do not use a catch-all homepage or dynamic-match shell, so unknown paths receive a genuine 404.
- GitHub Pages is the selected host. Direct `/sports-prediction/:id` URLs have been removed rather than generating scaled feed-derived pages. Cards retain their on-page odds and context; any future match preview should be a small, manually reviewed static page with original analysis.
- Deployment-specific behavior still needs verification on GitHub Pages. Local build and Express smoke tests are not a substitute for deployed URL inspection.
