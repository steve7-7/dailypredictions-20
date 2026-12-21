# High-impact ideas to challenge competitors

**Date:** 2026-12-18
**Status:** Proposal — these ideas are not implemented
**Scope:** Product, content, data, trust, acquisition, and revenue improvements for ScorePredicted

## Purpose

Convert ten product ideas into implementation-ready briefs. The central strategy is to compete through **verifiable accuracy, a better jackpot workflow, and mobile-first distribution**, rather than through more unsupported predictions or guaranteed-win claims.

Priority meanings:

- **P0 — Foundation:** trust, data integrity, and mobile prerequisites.
- **P1 — Differentiation:** retention and product advantages after the foundation is reliable.
- **P2 — Scale:** acquisition and community expansion after core workflows are trustworthy.

## Current constraints to address first

- The site already has manifest-driven match pages, league hubs, guides, calculators, original previews, sitemaps, and CI verification. These ideas should extend that foundation rather than duplicate it.
- The 2026-12-18 Supabase audit found jackpot schema objects but zero published snapshots, zero recorded import attempts, and no recorded import time. The public read policy exists, but `anon` and `authenticated` roles lack table `SELECT` privilege.
- No jackpot importer was found in the repository or connected Supabase Edge Functions. An external scheduler has not been ruled out.
- The RapidAPI documentation lists categories and jackpots endpoints, but authenticated endpoint functionality has not been verified from the development sandbox.
- Any supplied API credential must be rotated and kept in an approved secret manager, never in client code, documentation, or source control.

## Idea summary

| #   | Idea                          | Priority                    | Primary outcome                                  |
| --- | ----------------------------- | --------------------------- | ------------------------------------------------ |
| 1   | Verifiable performance center | P0                          | Prove accuracy with complete, immutable records  |
| 2   | Jackpot command center        | P0                          | Make jackpot research and slip building faster   |
| 3   | Jackpot difficulty analysis   | P1                          | Explain uncertainty instead of promising winners |
| 4   | Price and lineup alerts       | P1                          | Bring users back at decision-relevant moments    |
| 5   | Explainable predictions       | P0                          | Earn trust through evidence and uncertainty      |
| 6   | Smarter accumulator builder   | P1                          | Prevent avoidable slip-construction mistakes     |
| 7   | Verified community tipsters   | P2                          | Scale community content without manipulation     |
| 8   | Kenya-focused experience      | P0 mobile / P1 localization | Win on mobile, language, and local relevance     |
| 9   | Useful programmatic SEO       | P2                          | Capture long-tail search with substantive pages  |
| 10  | Transparent monetization      | P0 guardrail / P1 revenue   | Earn revenue without destroying trust            |

## 1. Verifiable performance center

**Priority:** P0
**Objective:** Make performance claims independently inspectable.

### MVP

- Assign every published pick a permanent ID and publication timestamp.
- Record the selected market, opening odds, current odds, closing odds, kickoff, and settled result when available.
- Provide an immutable public history with filters for league, market, tipster, and date range.
- Show ROI, yield, sample size, and closing-line value with clear formulas and empty states.
- Offer CSV export and a public methodology page.

### Acceptance criteria

- Losing and voided picks remain visible; corrections are append-only and explained.
- A pick cannot be published without its market, price, source, and timestamp.
- Missing closing odds or results remain explicitly unavailable rather than estimated.
- Aggregate figures always display sample size and avoid presenting win rate as proof of profitability.

### Success measures

- Percentage of picks with complete price and result snapshots.
- Number and age of unresolved corrections.
- Return visits to the record and methodology pages.
- ROI and closing-line value evaluated only over adequately sized samples.

### Dependencies and safeguards

Requires a reliable results feed, consistent UTC storage, settlement rules, and an append-only data model. Never delete unfavorable history or silently rewrite published odds.

## 2. Jackpot command center

**Priority:** P0, blocked by the jackpot data pipeline
**Objective:** Give users one reliable place to research jackpots and build slips.

### MVP

- Launch one reliably imported jackpot category before expanding to more operators.
- Display category, fixtures, kickoffs, closing time, available prices, and source freshness.
- Support exact-score and double-chance views where the source supplies those markets.
- Let users save and share a slip through a clean URL and WhatsApp-friendly text.
- Show loading, stale-data, unavailable, and empty states honestly.

### Acceptance criteria

- Every fixture and price links back to its source and capture time.
- Expired or closed jackpots cannot appear open for selection.
- No demonstration fixture, price, or result is substituted for missing upstream data.
- Shared slips preserve the underlying snapshot rather than silently changing with later prices.

### Success measures

- Import success rate and data freshness.
- Closing-time accuracy and stale-data incident count.
- Category-page engagement, saved slips, and completed shares.
- Number of unsupported or malformed upstream rows rejected.

### Dependencies and safeguards

Complete the importer, service-role-only import controls, and public read grant for published snapshots first. Keep upstream credentials server-side and rotate exposed credentials.

## 3. Jackpot difficulty analysis

**Priority:** P1
**Objective:** Help users understand uncertainty and elimination risk.

### MVP

- Calculate market-implied probabilities from validated decimal prices.
- Show combined market arithmetic for a selected slip.
- Highlight legs with missing prices, close markets, or high uncertainty.
- Explain which selections dominate the slip’s elimination risk.
- Provide a plain-language methodology and limitations panel.

### Acceptance criteria

- Market-implied probability is never described as a true or guaranteed win probability.
- Missing or invalid odds produce an unavailable result, not zero or fabricated values.
- Calculations handle overflow and invalid inputs safely.
- Recommendations do not encourage chasing losses or increasing stakes.

### Success measures

- Analysis completion and saved-slip rates.
- User comprehension in moderated testing.
- Calculation error reports and invalid-input test coverage.
- Absence of guaranteed-outcome wording in released UI.

### Dependencies and safeguards

Depends on Ideas 1, 2, and 5. Use market arithmetic as a comparison aid, not as an independent forecasting model.

## 4. Price and lineup alerts

**Priority:** P1
**Objective:** Notify users when new evidence can change a decision.

### MVP

- Let visitors follow selected teams, leagues, and jackpot categories.
- Notify them about significant price movement, confirmed lineup information, and approaching closing times.
- Provide channel-level preferences, quiet hours, unsubscribe controls, and delivery status.
- Start with email or web push before evaluating additional channels.

### Acceptance criteria

- Alerts require explicit opt-in and include an easy unsubscribe path.
- Lineup claims link to a reliable, timestamped source.
- Price alerts state the old price, new price, market, and capture time.
- Delivery retries are rate-limited and do not create duplicate notifications.

### Success measures

- Opt-in conversion and successful delivery rate.
- Seven- and thirty-day return visits from alert recipients.
- Unsubscribe, spam, and duplicate-delivery rates.
- Time from source change to notification.

### Dependencies and safeguards

Requires consent-aware storage, minimal personal data, secret server-side delivery credentials, and monitored queue failures. Do not send credentials or sensitive user data in URLs or logs.

## 5. Explainable predictions

**Priority:** P0
**Objective:** Replace unsupported confidence with inspectable reasoning.

### MVP

- Use a structured preview template for every editorial pick.
- Require verified fixture details, linked evidence, market context, uncertainty, and an invalidation condition.
- Separate sourced facts, market arithmetic, and editorial opinion visually.
- Display publication and market-check timestamps.

### Acceptance criteria

- Every factual claim has a source or is clearly labelled as opinion.
- Missing injuries, form, lineups, or statistics remain unavailable.
- Previews do not automatically append results or invent later team news.
- “Banker” and guaranteed-win language is prohibited.

### Success measures

- Percentage of previews passing the complete evidence checklist.
- Broken-source and correction rates.
- Reader trust in moderated tests.
- Return visits to explainers and methodology content.

### Dependencies and safeguards

Requires editorial review and source monitoring. Automation may assist formatting, but factual additions require verification.

## 6. Smarter accumulator builder

**Priority:** P1
**Objective:** Improve slip construction while keeping arithmetic transparent.

### MVP

- Extend the existing calculator with saveable slips and clear total-return/profit separation.
- Warn about duplicate, conflicting, and potentially correlated selections.
- Explain void, push, related-contingency, bonus, and cash-out limitations.
- Link each warning to a concise educational explanation.

### Acceptance criteria

- Existing valid arithmetic remains unchanged and regression-tested.
- Correlation warnings explain uncertainty rather than claiming certain settlement outcomes.
- Bookmaker-specific rules are sourced and dated where displayed.
- The tool does not recommend stake sizes or loss recovery.

### Success measures

- Calculator completion and saved-slip rates.
- Warning acknowledgement and subsequent slip edits.
- Arithmetic regression failures and user-reported errors.
- Comprehension of total return versus profit.

### Dependencies and safeguards

Build on the validated calculator engine. Keep standard arithmetic separate from optional bookmaker-specific rules.

## 7. Verified community tipsters

**Priority:** P2
**Objective:** Add community depth without creating a manipulable leaderboard.

### MVP

- Create public tipster profiles with complete pick histories and timestamps.
- Verify identity and record ownership before awarding a verified badge.
- Separate staff picks, verified community picks, and unverified submissions.
- Provide reporting, moderation, and correction workflows.

### Acceptance criteria

- Rankings cannot be improved by deleting picks or backdating timestamps.
- Paid placement cannot influence verified rankings.
- Sample size and tracking duration appear beside every performance figure.
- Moderation decisions and appeals are documented.

### Success measures

- Percentage of listed tipsters with verified identities and complete histories.
- Manipulation reports and resolution time.
- Quality of community engagement rather than raw submission volume.
- Retention of visitors following verified tipsters.

### Dependencies and safeguards

Do not launch rankings until Idea 1 can enforce complete histories. Include privacy, harassment, and impersonation controls.

## 8. Kenya-focused experience

**Priority:** P0 for mobile performance; P1 for localization
**Objective:** Make the product faster, clearer, and more relevant to the local audience.

### MVP

- Set page-weight and Core Web Vitals budgets for mobile connections.
- Offer a low-data mode and accessible, touch-friendly slip workflows.
- Support easy WhatsApp sharing.
- Introduce professionally reviewed English/Swahili content for a small initial page set.
- Document local bookmaker settlement rules using dated sources.

### Acceptance criteria

- Core workflows remain usable on small screens and slower connections.
- Translations are reviewed by a fluent editor rather than published unreviewed.
- Local rules are sourced and never generalized across bookmakers.
- Accessibility checks cover keyboard use, labels, contrast, and focus states.

### Success measures

- Mobile page weight, load performance, and Core Web Vitals.
- Workflow completion on small screens.
- WhatsApp share completion and referred return visits.
- Localized-page engagement and correction reports.

### Dependencies and safeguards

Requires performance monitoring, translation ownership, accessibility testing, and local editorial review. Do not reduce data quality to improve page weight.

## 9. Useful programmatic SEO

**Priority:** P2
**Objective:** Capture long-tail search demand with pages that provide genuine utility.

### MVP

- Identify search demand before creating templates.
- Launch a small set of data-rich team, fixture, league, or jackpot-category pages.
- Add unique analysis, current source data, internal links, and appropriate structured data.
- Register only eligible canonical URLs in prerender and sitemap outputs.

### Acceptance criteria

- Every indexed page has substantive unique content and a clear purpose.
- Thin, duplicate, stale, or unknown-match pages are not indexable.
- Canonicals, metadata, internal links, and XML sitemaps stay synchronized.
- Generated pages fail closed when required real data is unavailable.

### Success measures

- Non-brand organic clicks and rankings for intended queries.
- Indexed-page validity and crawl errors.
- Engagement and internal-link click-through rates.
- Number of thin or duplicate pages detected and removed.

### Dependencies and safeguards

Depends on reliable data from Ideas 1, 2, and 5. Automation must not become a route to mass-produced doorway content.

## 10. Transparent monetization

**Priority:** P0 guardrail; P1 revenue experimentation
**Objective:** Sustain the product without compromising editorial independence.

### MVP

- Label affiliate links, sponsored placements, and commercial relationships clearly.
- Separate advertising from editorial rankings and verified performance.
- Evaluate premium alerts or deeper analytics before considering paid picks.
- Publish an advertising and affiliate disclosure policy.

### Acceptance criteria

- Payment never changes a pick, rank, review, or performance record.
- Premium offers never promise guaranteed outcomes.
- Sponsored content is distinguishable from independent editorial content.
- Responsible-play and complaint channels remain easy to find.

### Success measures

- Disclosure coverage and policy comprehension.
- Revenue per engaged session without growth in complaints or misleading claims.
- Affiliate-link and sponsored-content labelling audit results.
- User trust in moderated research.

### Dependencies and safeguards

Requires commercial review and ongoing editorial audits. Trust is a product asset, not a placement to be sold.

## Recommended delivery sequence

### Phase 0 — Foundation and trust

1. Complete the jackpot importer and public read configuration for Idea 2.
2. Implement the append-only record model and methodology for Idea 1.
3. Apply the evidence template from Idea 5.
4. Establish mobile performance and accessibility budgets from Idea 8.
5. Add monetization and responsible-play guardrails from Idea 10.

### Phase 1 — Differentiation and retention

6. Launch one excellent jackpot category workflow from Idea 2.
7. Add difficulty analysis from Idea 3.
8. Introduce consent-based alerts from Idea 4.
9. Extend the accumulator builder from Idea 6.
10. Expand localization after the initial English/Swahili review workflow is proven.

### Phase 2 — Scale

11. Introduce verified community tipsters from Idea 7.
12. Expand programmatic SEO from Idea 9 only where real data and search demand justify it.

## Cross-product non-negotiables

- Never fabricate fixtures, prices, form, injuries, lineups, results, or performance figures.
- Never describe market arithmetic or editorial analysis as a guaranteed outcome.
- Keep source timestamps, uncertainty, and correction histories visible.
- Do not encourage chasing losses, excessive staking, or artificial urgency.
- Keep responsible-play information, age-appropriate messaging, and limit tools visible.
- Collect minimal personal data and obtain consent for alerts and localization preferences.
- Use real-feed production builds; never deploy fixture-derived output.
- Protect credentials in approved server-side secret storage and rotate exposed keys.

## Open decisions for subsequent specifications

- Which jackpot operators and categories should launch first?
- Which alert channels are appropriate, and what consent and retention rules apply?
- What identity and history checks qualify a community tipster as verified?
- Which pages should receive professionally reviewed Swahili translations first?
- Which premium capabilities, if any, provide value without selling guaranteed picks?

## Next step

Turn the P0 items into technical specifications covering data models, routes, ownership, failure states, acceptance tests, and release measurements. Do not begin large-scale community rankings or programmatic SEO before the underlying records and jackpot data are reliable.
