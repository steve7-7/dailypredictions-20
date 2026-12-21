# Competitor gap analysis: Football Prediction AI, Forebet, and ScorePredicted

**Review date:** 2026-12-18
**Status:** External-page review and product recommendation; no competitor features have been implemented
**Companion document:** [High-impact ideas](high-impact-ideas.md)

## Executive conclusion

Do not respond to these competitors with a larger, denser prediction board. Their visible breadth is substantial, but breadth alone would increase data and moderation costs without solving ScorePredicted's more immediate trust problem.

The recommended sequence is:

1. **Restore a verifiable performance record before making new performance claims.** The fetched `/stats` page displayed `Error Loading Stats — Failed to fetch: 404`. Source inspection shows that the browser requests `/api/performance-stats?market=classic`, which proxies `https://betigolo-tips.p.rapidapi.com/premium/history`. The root cause has not been established.
2. **Publish prediction snapshots and settlement rules, then add market/window statistics with denominators.** Football Prediction AI exposes market and recent-window performance; Forebet exposes dated prediction archives and visible settled outcomes. ScorePredicted's fetched history shell still said `Loading history…`, so settled-record availability is not verified.
3. **Explain the existing prediction method precisely.** Football Prediction AI documents its provider relationship, inputs, probability/odds relationship, and value formula. Forebet documents algorithmic generation, informational use, live-update behavior, outcome colors, and Kelly-based selection. ScorePredicted's About page states broad transparency principles but not an equivalent end-to-end method.
4. **Deepen a small set of match pages rather than imitate every column.** Form, H2H with sample size, standings context, and explicit evidence timestamps are useful additions. Correct scores, weather, live minute-by-minute models, goalscorer/corner/card markets, and very broad league coverage should follow only after reliable source data and settlement exist.
5. **Use Football Prediction AI's transparency gaps as differentiation opportunities.** Its fetched pages contained large or inconsistent coverage claims, a supported-competitions list that was not obviously current, very small samples in some match context, and provider-controlled removal of low-confidence markets. ScorePredicted can show actual denominators, dated evidence, and an append-only withdrawn-pick record instead.

This is a review of publicly fetched pages and selected repository code, **not** a traffic, revenue, model-accuracy, or search-ranking audit. Dynamic counts and percentages are observations at fetch time, not stable benchmarks.

## Sources and limits

| Site                                                        | Pages reviewed                                                                                                             | What this supports                                                                                                               |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [Football Prediction AI](https://footballpredictionai.com/) | Home, How It Works, Predictions Today, Supported Competitions, and the Hai Phong vs Cong An Ho Chi Minh City match page    | Visible prediction fields, provider/value methodology, market/window performance, match context, and archive/navigation patterns |
| [Forebet](https://www.forebet.com/en/)                      | Home, Today, Top Predictions, Values, Yesterday, FAQ, How to Use Forebet, and the Zaqatala FK vs Shahdagh Qusar match page | Market/navigation breadth, match context, settled-result presentation, value methodology, and dated archive structure            |
| [ScorePredicted](https://dailyfreepredictions.hyper.co.ke/) | Home, About, Stats, and Past Predictions, plus selected client/server source files                                         | Current public positioning and two observed delivery problems; no claim that client-side history was fully executed              |

Forebet's fetched navigation and table extraction were noisy. This review therefore uses its visible feature labels and methodology text, not garbled row-level probabilities or odds. Football Prediction AI's fetched pages were dated 2026-12-21 while this review is dated 2026-12-18; those timestamps are reported as displayed and are not treated as proof of freshness or a reliable publishing clock.

## Side-by-side comparison

| Dimension                | Football Prediction AI                                                                                                                                                     | Forebet                                                                                                                                                        | ScorePredicted — observed position                                                                                                       | Recommended response                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Core prediction view     | Market, pick, odds, probability, result, and stats; correct, incorrect, and pending rows; some odds were `N/A`                                                             | Probability, 1X2, prediction, correct score, average goals, weather, coefficients, score, and live coefficient columns                                         | Homepage showed 11 of 11 picks across several sports, ESPN pre-match odds, market-favourite labels, timestamps, and no-guarantee wording | Keep the clearer multi-sport focus; add explicit market status and complete price/result provenance rather than copying every column     |
| Methodology              | Says a third party controls and generates the model; documents possible inputs, provider strength ratings, aggregated decimal odds, and `Value Score = Odds × Probability` | Says predictions are algorithm-generated without human adjustment; explains probabilities, informational use, live updates, and Kelly-based Value/Top sections | About page promises data-led, transparent, responsible information but does not yet explain the full generation and settlement pipeline  | Publish a precise methodology and change log; do not relabel a simple edge as Kelly or a market favourite as a model probability         |
| Match evidence           | Last-10 form and H2H; the reviewed H2H example contained only two meetings                                                                                                 | Form, H2H, standings, recent matches, previews, availability context, and additional statistical breakdowns                                                    | Match pages already include odds and corrected standings; depth varies with available feeds                                              | Add form/H2H only with dates, competition, sample size, and source freshness; show `unavailable` rather than inferring evidence          |
| Performance tracking     | Percentages by market and yesterday/7/14/30-day windows, with an update timestamp                                                                                          | Upcoming/finished views and visible correct/incorrect presentation; dated archive calendar                                                                     | Stats promises accuracy, ROI, and win rate but the fetched page failed with 404                                                          | Fix delivery first; then publish settled, pending, void, and unavailable counts plus denominators and formulas                           |
| History and discovery    | Today/tomorrow/yesterday pages, recorded results, historical performance, guides, and a supported-competitions directory                                                   | Today/tomorrow/weekend/yesterday/all predictions, regional lists, countries, leagues, and a date calendar                                                      | History search/filter UI exists, league hubs/guides/sitemaps exist, but fetched history content remained in its loading shell            | Make settled history crawlable and verifiable; add date/market filters before expanding programmatic page count                          |
| Value workflow           | Odds × probability score, with scores above 1 described as potential value                                                                                                 | Value and Top Predictions selections based mainly on Kelly Criterion and probability thresholds                                                                | Existing metric is rounded model confidence minus rounded raw implied probability, with a five-point display threshold                   | Define one canonical probability and price snapshot; document margin handling and expected value separately from the existing edge label |
| Coverage                 | Supported-competitions page lists confederation groupings and leagues; some names/placeholders look stale                                                                  | Very broad sport, country, region, league, and market navigation                                                                                               | Multi-sport coverage and editorial hubs already exist                                                                                    | Do not chase raw league count. Expand only where complete fixtures, prices, results, and ownership are supportable                       |
| Trust and responsibility | No-guarantee/performance caveats and provider disclosure                                                                                                                   | Explicitly says it is not a betting site, has no paid predictions, uses no human adjustment, and provides outcome-color and live-update explanations           | Responsible-betting copy and data-source labels are visible                                                                              | Add snapshot history, settlement rules, correction log, methodology version, and unambiguous informational-only wording                  |

## What to adopt, adapt, or avoid

### Adopt now

- **A public prediction ledger:** permanent pick ID, match, market, selection, publication time, price and source, model/probability version, kickoff, result, settlement state, and correction history.
- **Performance denominators:** wins, losses, pushes/voids, pending, and unavailable results shown beside every percentage. Include flat-stake assumptions and units for ROI; never present win rate alone as profit evidence.
- **Dated match evidence:** recent form and H2H rows with actual dates, competitions, venues where available, and sample counts. A two-match H2H sample must not read like a robust trend.
- **Explicit lifecycle states:** upcoming, live, settled, void, postponed, withdrawn, and data unavailable. Preserve the original published snapshot when a provider withdraws a market.
- **Methodology and correction pages:** source ownership, update cadence, probability meaning, price timestamp, value formula, settlement rules, known limitations, and a visible change log.

### Adapt to ScorePredicted's strengths

- **Multi-sport clarity:** retain the focused cross-sport board instead of building a Forebet-like maze of markets. Add filters only when the underlying records support them.
- **Existing match and league foundation:** extend current match pages, standings, guides, calculators, manifests, and prerender verification rather than creating a parallel content system.
- **Existing value-edge metric:** retain the understandable `confidence − implied probability` display only after defining whether confidence is a true outcome probability. Raw `1 / decimal odds` includes bookmaker margin and is not directly comparable across markets without disclosure.
- **Africa/Kenya relevance:** use reliable local league and jackpot data as a focused advantage. Do not claim localization or coverage that the feeds cannot support.

### Avoid copying

- Correct-score, weather, live coefficient, and minute-by-minute prediction columns without licensed/reliable inputs and a tested settlement model.
- A league-count arms race or automatically generated pages with thin, duplicated content.
- High win-rate headlines without sample sizes, losing picks, pending picks, price assumptions, or closing-line context.
- Kelly stake sizing presented as a recommendation. If Kelly is ever shown, label it as a mathematical calculation with estimation risk, cap exposure, and provide a no-stake/fractional option.
- Copying competitor wording or presenting a third-party model as ScorePredicted's own. Provider rights, attribution, and terms need review before reuse.

## Observed issues and opportunities — not established facts

1. **ScorePredicted stats failure is verified at page level; its cause is not.** `client/pages/Stats.tsx` requests the relative API path and surfaces non-OK responses. `server/routes/performance-stats.ts` forwards to the Betigolo premium-history endpoint and returns upstream errors. A production 404 could originate at the static host, application route, or upstream provider; this review did not capture the API response directly.
2. **The ESPN standings warning is a data-contract issue, not prediction accuracy.** `TeamStandingsPanel` intentionally refuses to infer missing `winPercent`. On the fetched stats page, 20 rows lacked a usable value. Keep that honest empty state or map a documented equivalent field with tests; do not substitute prediction accuracy.
3. **The history page is unverified, not proven broken.** A static page fetch returned only `Loading history…`. Browser execution, API response, and settled rows still need an end-to-end check.
4. **Football Prediction AI's displayed coverage claims need reconciliation.** Its fetched pages showed very large cumulative/model coverage numbers alongside a much smaller supported-competitions directory. This is an opportunity for ScorePredicted to define exactly what its counters mean, not evidence that the competitor is fraudulent.
5. **Small samples and changing provider data matter.** The reviewed Football Prediction AI match had two H2H meetings and some `N/A` odds on its daily table. Its methodology also says markets may disappear below a provider quality threshold. ScorePredicted should expose sample size and retain withdrawn picks with reason and timestamp.
6. **Displayed dates are inconsistent with the review clock.** Football Prediction AI pages displayed 2026-12-21 timestamps during a 2026-12-18 review. Treat this as a prompt to validate ScorePredicted's own clock/timezone rendering, not as proof of why the competitor's dates differ.

## Mapping to the ten high-impact ideas

| Idea                                 | Competitor evidence                                                                                                                    | Priority adjustment and next deliverable                                                                                                                                |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Verifiable performance center** | Directly reflected in Football Prediction AI's market/window stats and Forebet's dated, settled views                                  | **Remain first P0.** Add a production API/history smoke gate, then implement the immutable ledger, denominators, settlement methodology, CSV export, and correction log |
| **2. Jackpot command center**        | Neither reviewed competitor demonstrates the proposed jackpot slip workflow in the fetched pages                                       | **Keep as a separate P0 data-pipeline workstream.** Do not let general competitor feature parity delay importer, permissions, source freshness, and snapshot work       |
| **3. Jackpot difficulty analysis**   | Forebet's probabilities and match context show the value of explaining uncertainty                                                     | **P1 after idea 2.** Reuse the evidence/uncertainty components, but only with real jackpot fixtures and rules                                                           |
| **4. Price and lineup alerts**       | Forebet exposes live coefficients and availability context; Football Prediction AI timestamps prediction updates                       | **P1 after ledger integrity.** Alert on user-selected snapshot changes with source/time; do not promise lineup data until a dependable feed exists                      |
| **5. Explainable predictions**       | Both competitors publish more explicit methodology and richer match evidence                                                           | **Raise urgency within P0.** Publish methodology v1 and add dated form/H2H/sample counts to a pilot set of match pages                                                  |
| **6. Smarter accumulator builder**   | Competitors expose multiple markets and value lists, but the reviewed pages do not establish a superior slip builder                   | **Keep P1.** Differentiate through correlation warnings, price timestamps, and legitimate/void-leg rules rather than more legs                                          |
| **7. Verified community tipsters**   | Football Prediction AI exposes performance by market; Forebet emphasizes algorithmic, non-human-adjusted output                        | **Keep P2.** If introduced, require the same immutable ledger and denominators; label human/editorial and automated picks distinctly                                    |
| **8. Kenya-focused experience**      | Forebet has Africa/regional navigation; neither reviewed page proves a strong Kenyan jackpot/mobile workflow                           | **Retain P0 mobile / P1 localization.** Validate actual Kenyan league/jackpot demand and language needs before building localized page volume                           |
| **9. Useful programmatic SEO**       | Both competitors have extensive league, country, date, and match URL structures                                                        | **Keep P2 behind content quality gates.** First make match/history/stat pages complete and indexable; then expand only with unique, maintained data                     |
| **10. Transparent monetization**     | Forebet explicitly says its features are free and it is not a betting site; Football Prediction AI discloses third-party model control | **Retain P0 guardrail.** Disclose affiliates, sponsors, data providers, and editorial vs automated selections before adding paid or VIP claims                          |

## Recommended delivery order

### Phase 0 — Trust recovery and measurement (immediate)

- Capture the production `/api/performance-stats?market=classic` status, response body, and server log; identify whether the 404 is host routing or upstream.
- Run a real-browser check of `/stats` and `/past-predictions`, including API responses and settled/empty/error states. Add these routes to production verification; the existing app smoke test only establishes that routes render in jsdom.
- Freeze new accuracy/ROI promotional claims until the underlying records and formulas can be inspected.
- Add a methodology page covering sources, timestamps, probability/odds meaning, settlement, voids, corrections, and responsible use.

**Exit criteria:** stats and history either show real records or a truthful, actionable unavailable state; no silent demo values; production checks cover API status and client-settled content.

### Phase 1 — Verifiable record and explainable match pilot

- Implement the permanent prediction snapshot/ledger and append-only corrections.
- Publish overall and per-market performance with sample sizes, pending/void/unavailable counts, time windows, and flat-stake ROI assumptions.
- Pilot form, H2H, and standings context on a small set of high-quality match pages. Show evidence dates, sample counts, and source freshness.
- Reconcile the current value-edge formula and raw implied probability; document bookmaker margin and do not call it Kelly.

**Exit criteria:** every displayed aggregate can be drilled down to underlying picks; corrected/withdrawn picks remain visible; match evidence never invents missing samples.

### Phase 2 — Focused differentiation

- Add date/market/league history filters and crawlable settled-match pages.
- Complete one jackpot import and slip-sharing workflow before adding difficulty scores.
- Add opt-in price/status alerts tied to immutable snapshots.
- Expand Kenya/Africa content only where reliable data and editorial ownership exist.

### Phase 3 — Scale only after quality gates

- Add further markets, correct-score projections, or live predictions only with reliable inputs, testing, and settlement support.
- Expand programmatic league/country/date pages only when each page has unique maintained value.
- Consider community tipsters or monetization only with equivalent verification, disclosures, and abuse controls.

## Suggested success measures

These are product-quality measures, not promised traffic or revenue outcomes:

- Percentage of published picks with complete immutable price, timestamp, market, and result snapshots.
- Percentage of aggregate statistics accompanied by denominators and drill-down records.
- Number/age of unresolved corrections and withdrawn picks.
- Production stats/history success rate and time to detect stale or failed data.
- Percentage of match-evidence rows with source, date, and sample count.
- Return use of history/methodology pages and completed slip shares, segmented without exposing personal data.
- Count of thin/duplicate programmatic pages rejected by quality gates.

## Decision

**Prioritize trust infrastructure and explainability over competitor feature-volume parity.** Football Prediction AI is the closer reference for performance windows and value presentation; Forebet is the reference for navigation, match context, and archive structure. ScorePredicted should borrow their verifiable-information patterns while differentiating through complete records, explicit uncertainty, multi-sport clarity, and a reliable Kenya/jackpot workflow.
