export interface EditorialFaq {
  question: string;
  answer: string;
}

export interface EditorialSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LeagueHub {
  slug: string;
  name: string;
  shortName: string;
  espnLeaguePath: string;
  boardPath: string;
  boardLabel: string;
  title: string;
  description: string;
  keywords: string[];
  intro: string;
  sections: EditorialSection[];
  faqs: EditorialFaq[];
}

export interface FocusGuide {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  readingTime: string;
  hubSlugs: string[];
  calculatorPath?: string;
  sections: EditorialSection[];
  faqs: EditorialFaq[];
}

export interface MatchPreviewSource {
  label: string;
  url: string;
  note: string;
}

export interface MatchPreview {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  publishedDate: string;
  competition: string;
  leagueSlug: string;
  espnLeaguePath: string;
  espnEventId: number;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  venue: string;
  marketProvider: string;
  marketSelection: string;
  marketAmerican: number;
  totalLine: number;
  marketCheckedDate: string;
  statusNote: string;
  sections: EditorialSection[];
  sources: MatchPreviewSource[];
  faqs: EditorialFaq[];
}

export const CALCULATOR_ROUTES = [
  {
    slug: "odds-converter",
    path: "/calculators/odds-converter",
    title: "Odds converter and implied probability",
    description:
      "Convert decimal, American and fractional odds, then see the bookmaker-implied probability.",
  },
  {
    slug: "accumulator-payout",
    path: "/calculators/accumulator-payout",
    title: "Accumulator payout calculator",
    description:
      "Combine decimal prices and a stake to calculate potential return, profit and combined market probability.",
  },
] as const;

export function leagueHubPath(slug: string): string {
  return `/leagues/${encodeURIComponent(slug)}`;
}

export function focusGuidePath(slug: string): string {
  return `/betting-guides/${encodeURIComponent(slug)}`;
}

export function matchPreviewPath(slug: string): string {
  return `/match-previews/${encodeURIComponent(slug)}`;
}

export const LEAGUE_HUBS: readonly LeagueHub[] = [
  {
    slug: "premier-league",
    name: "Premier League",
    shortName: "Premier League",
    espnLeaguePath: "soccer/eng.1",
    boardPath: "/sports-prediction",
    boardLabel: "Open the full sports prediction board",
    title: "Premier League predictions, fixtures and match analysis",
    description:
      "Premier League fixtures, time-checked ESPN prices, standings and a repeatable match-preview checklist without guaranteed picks.",
    keywords: [
      "Premier League predictions",
      "Premier League fixtures",
      "Premier League odds",
      "Premier League standings",
      "English football match analysis",
    ],
    intro:
      "Follow current Premier League matchups, compare available market prices and use the same evidence checklist for every preview. Match links and prices come from the published build-time ESPN manifest; standings load separately, and the analysis below is evergreen editorial context.",
    sections: [
      {
        heading: "Build a Premier League preview from evidence",
        paragraphs: [
          "Start with the confirmed fixture and kickoff, then check current team news close to publication. A preview should separate verified facts from opinion: the venue and listed price are facts; a judgment about control, fatigue or tactical matchup must say why it matters.",
          "Use recent performance as context rather than a standalone forecast. Home and away splits, rest days, injuries and schedule congestion can change the interpretation of a short price, but none guarantees a result.",
        ],
        bullets: [
          "Confirm the competition, teams, kickoff and venue before analysing the match.",
          "Compare the selected outcome's own price with the other available markets.",
          "Record what would invalidate the preview, such as a major lineup change or a substantial price move.",
        ],
      },
      {
        heading: "Read the market without treating it as a forecast",
        paragraphs: [
          "Decimal odds convert to an implied probability with 100 ÷ decimal odds. That number includes the bookmaker's margin and is not an independent estimate of the true chance. Our odds converter shows the arithmetic so you can inspect it yourself.",
          "A short favourite price can coexist with meaningful uncertainty. Compare prices across the full market, check whether a draw price is available, and avoid describing an implied probability as a guaranteed win rate.",
        ],
      },
      {
        heading: "Current fixtures and standings",
        paragraphs: [
          "The match list above contains only eligible games from this build's ESPN manifest. If a game is absent, no replacement fixture or price is invented. Standings are loaded separately from ESPN and show an explicit message when unavailable.",
        ],
      },
    ],
    faqs: [
      {
        question: "Where do the Premier League match links come from?",
        answer:
          "They come from the same build-time ESPN match manifest used by the prediction board. Only eligible matches with real teams, kickoff and a valid selected price receive links.",
      },
      {
        question: "Does a short price make a Premier League pick safe?",
        answer:
          "No. A short price only describes the market at a particular time. Team news, price movement and the inherent uncertainty of sport still matter.",
      },
      {
        question: "How is implied probability calculated?",
        answer:
          "Divide 100 by the decimal price. For example, decimal odds of 2.00 imply 50% before considering any bookmaker margin or your own assessment.",
      },
    ],
  },
  {
    slug: "nfl",
    name: "NFL",
    shortName: "NFL",
    espnLeaguePath: "football/nfl",
    boardPath: "/nfl?competition=nfl-regular-season&type=NFL",
    boardLabel: "Open the NFL and NCAA football board",
    title: "NFL predictions, matchups and weekly football analysis",
    description:
      "NFL fixtures, current ESPN moneylines, totals, standings and a practical weekly matchup research framework.",
    keywords: [
      "NFL predictions",
      "NFL odds",
      "NFL schedule",
      "NFL standings",
      "NFL matchup analysis",
    ],
    intro:
      "Review current NFL matchups, moneylines, spreads and totals alongside a consistent weekly research process. Generated match links use real ESPN build data; unavailable injuries, form and statistics remain unavailable rather than being estimated.",
    sections: [
      {
        heading: "A weekly NFL research routine",
        paragraphs: [
          "Begin with the official injury report and likely roster availability, then review recent performance in the context of opponent strength and game situation. A team's aggregate record does not explain every matchup on its own.",
          "Write down the main question before looking for a pick: which pass or run matchup is most important, how might game script affect the total, and what information would change your interpretation?",
        ],
        bullets: [
          "Separate confirmed availability from speculation and monitor late updates.",
          "Compare moneyline, spread and total markets instead of treating them as interchangeable.",
          "Account for travel, rest and venue only when reliable schedule information supports it.",
        ],
      },
      {
        heading: "Spreads, totals and moneylines answer different questions",
        paragraphs: [
          "A moneyline concerns the winner, a spread concerns the margin relative to a line, and a total concerns combined scoring relative to another line. The same team can be attractive in one framework and unattractive in another.",
          "Use the accumulator calculator to inspect combined prices, but remember that multiplying legs increases the number of outcomes that must all succeed. A large potential return is not evidence of a large true probability.",
        ],
      },
      {
        heading: "Current NFL data on this hub",
        paragraphs: [
          "Fixtures above are filtered from the complete generated manifest by ESPN league path. Standings come from ESPN's current standings endpoint. Empty and error states are intentional and prevent stale or fabricated figures from filling the page.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "What is the difference between an NFL spread and a moneyline?",
        answer:
          "A spread adjusts the margin used to settle a selection, while a moneyline selects the outright winner. Their prices and risk profiles are different.",
      },
      {
        question: "Does the hub estimate missing injuries or form?",
        answer:
          "No. Only supplied ESPN fields are displayed. Missing information stays hidden or is labelled unavailable.",
      },
      {
        question: "Can I calculate an NFL accumulator here?",
        answer:
          "Yes. Enter each decimal price and your stake in the accumulator calculator to see potential return and profit before placing any bet.",
      },
    ],
  },
  {
    slug: "nba",
    name: "NBA",
    shortName: "NBA",
    espnLeaguePath: "basketball/nba",
    boardPath: "/basketball?league=nba",
    boardLabel: "Open the basketball prediction board",
    title: "NBA predictions, matchups and schedule analysis",
    description:
      "NBA fixtures, current ESPN prices, standings and a schedule-aware approach to basketball matchup analysis.",
    keywords: [
      "NBA predictions",
      "NBA odds",
      "NBA schedule",
      "NBA standings",
      "basketball matchup analysis",
    ],
    intro:
      "Explore current NBA matchups and market prices with a schedule-aware research checklist. The hub uses generated ESPN match data and live standings, while its editorial guidance remains useful between game days.",
    sections: [
      {
        heading: "Put the NBA schedule inside the analysis",
        paragraphs: [
          "Back-to-back games, travel and recent minutes can affect availability and performance, but their impact varies by team and player. Verify the schedule and actual workload before drawing a conclusion; do not assign an invented fatigue penalty.",
          "Pace, shooting variance and matchup style can all shape a total. A season average is a summary, not a promise about the next game.",
        ],
        bullets: [
          "Check confirmed rest, travel and player availability before comparing prices.",
          "Distinguish a team's scoring average from the expected matchup pace.",
          "Recheck late injury news and the current total rather than relying on an old screenshot.",
        ],
      },
      {
        heading: "Use basketball markets for their actual settlement rules",
        paragraphs: [
          "Moneylines, spreads and totals have different settlement conditions, and overtime rules can matter. Read the bookmaker's rules before calculating a return or comparing two offers.",
          "Implied probability is arithmetic derived from price, not a model owned by this site. Our converter makes that distinction visible and never turns a market percentage into a guaranteed outcome.",
        ],
      },
      {
        heading: "Current NBA fixtures and team context",
        paragraphs: [
          "Every match link above comes from the current build manifest and retains its real kickoff and selected price. The standings table is populated only when ESPN returns usable rows; no demonstration teams or win percentages are substituted.",
        ],
      },
    ],
    faqs: [
      {
        question: "Should every NBA back-to-back receive the same adjustment?",
        answer:
          "No. Travel, minutes, roster availability and team style differ. Verify the specific circumstances instead of applying a universal fatigue formula.",
      },
      {
        question: "What does an NBA total represent?",
        answer:
          "A total is a combined-scoring line. Over and under selections settle against that line under the bookmaker's stated rules, including any overtime treatment.",
      },
      {
        question: "Are the NBA standings prediction accuracy figures?",
        answer:
          "No. They are ESPN team standings and win percentages, separate from any prediction-performance metric.",
      },
    ],
  },
];

export const FOCUSED_GUIDES: readonly FocusGuide[] = [
  {
    slug: "decimal-odds-explained",
    title: "Decimal odds explained with implied probability",
    description:
      "Learn what decimal odds include, how to calculate total return and how to convert a price into implied probability.",
    keywords: [
      "decimal odds",
      "implied probability",
      "odds explained",
      "betting returns",
    ],
    readingTime: "5 min read",
    hubSlugs: ["premier-league", "nfl", "nba"],
    calculatorPath: "/calculators/odds-converter",
    sections: [
      {
        heading: "Decimal odds include the returned stake",
        paragraphs: [
          "A decimal price of 2.50 means a 10-unit stake returns 25 units in total if the selection wins: the original 10 units plus 15 units of profit. Potential profit is therefore stake × (decimal odds − 1), while total return is stake × decimal odds.",
          "This differs from profit-only formats. Always check whether a displayed figure describes total return or profit before comparing offers.",
        ],
        bullets: [
          "Total return = stake × decimal odds",
          "Profit = total return − stake",
          "Decimal odds must be greater than 1.00 for a positive-profit market",
        ],
      },
      {
        heading: "Convert price to implied probability",
        paragraphs: [
          "Implied probability is 1 ÷ decimal odds, or 100 ÷ decimal odds when expressed as a percentage. Decimal odds of 2.00 imply 50%; odds of 4.00 imply 25%.",
          "The implied figure is derived from the market price. It is not an independent forecast, and adding the implied percentages for all outcomes can exceed 100% because of the bookmaker's margin.",
        ],
      },
      {
        heading: "Use the number as a comparison tool",
        paragraphs: [
          "Compare the same market, settlement rules and timestamp across prices. A probability calculated from one bookmaker's odds should not be presented as the true chance of an outcome. Our converter performs the arithmetic without recommending a stake.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does decimal odds of 2.00 double your money?",
        answer:
          "It doubles the total return including stake. A 10-unit stake returns 20 units, of which 10 units are profit.",
      },
      {
        question: "Is implied probability the true win probability?",
        answer:
          "No. It is the probability implied by a price and may include bookmaker margin.",
      },
    ],
  },
  {
    slug: "american-fractional-odds",
    title: "American and fractional odds explained",
    description:
      "Understand positive and negative American prices, fractional profit ratios and how both convert to decimal odds.",
    keywords: [
      "American odds",
      "fractional odds",
      "moneyline odds",
      "odds conversion",
    ],
    readingTime: "6 min read",
    hubSlugs: ["nfl", "nba"],
    calculatorPath: "/calculators/odds-converter",
    sections: [
      {
        heading: "Positive and negative American prices",
        paragraphs: [
          "A positive American price shows the profit on a 100-unit stake. At +250, a winning 100-unit stake earns 250 units of profit and returns 350 units overall. A negative price shows the stake needed to earn 100 units of profit; at −200, staking 200 units earns 100 units of profit.",
          "The sign does not describe how likely the outcome is by itself. Convert the price to decimal form before comparing it with another format.",
        ],
      },
      {
        heading: "Fractional odds show profit relative to stake",
        paragraphs: [
          "Fractional odds of 5/2 mean 5 units of profit for every 2 units staked. The decimal equivalent is 1 + 5 ÷ 2 = 3.50. A 4-unit stake would therefore return 14 units in total, including the stake.",
          "Fractional displays are often simplified to whole-number ratios, but the underlying conversion also works with decimal numerators when a bookmaker uses them.",
        ],
        bullets: [
          "Positive American to decimal: 1 + American ÷ 100",
          "Negative American to decimal: 1 + 100 ÷ absolute American",
          "Fractional to decimal: 1 + numerator ÷ denominator",
        ],
      },
      {
        heading: "Check the format before calculating",
        paragraphs: [
          "Entering −150 into a decimal field or 3/1 into an American field produces a different meaning, not merely a different display. Use the format selector in the odds converter and resolve any validation error before relying on the result.",
        ],
      },
    ],
    faqs: [
      {
        question: "What does +200 mean?",
        answer:
          "A winning 100-unit stake earns 200 units of profit. Decimal odds are 3.00 and total return on 100 units is 300 units.",
      },
      {
        question: "What is 1/2 in decimal odds?",
        answer:
          "Decimal odds are 1.50: one unit of profit for every two units staked, plus the returned stake.",
      },
    ],
  },
  {
    slug: "accumulator-payouts",
    title: "How accumulator payouts are calculated",
    description:
      "See how decimal prices combine, why every leg must win and how to calculate potential accumulator return and profit.",
    keywords: [
      "accumulator calculator",
      "parlay payout",
      "combined odds",
      "multiple bets",
    ],
    readingTime: "6 min read",
    hubSlugs: ["premier-league", "nfl", "nba"],
    calculatorPath: "/calculators/accumulator-payout",
    sections: [
      {
        heading: "Multiply the decimal prices",
        paragraphs: [
          "For a standard accumulator with decimal prices 1.80, 2.00 and 2.50, the combined decimal price is 1.80 × 2.00 × 2.50 = 9.00. A 10-unit stake has a potential total return of 90 units and potential profit of 80 units if every selection wins.",
          "One losing leg normally settles the entire accumulator as a loss, subject to the bookmaker's specific rules. Voids, pushes and related-contingency restrictions can change the calculation.",
        ],
      },
      {
        heading: "A larger return also means more ways to lose",
        paragraphs: [
          "Every added leg introduces another result that must go the right way. The product of leg implied probabilities can describe the combined market arithmetic, but it is not a true win forecast and does not remove bookmaker margin.",
          "Never interpret a large potential payout as evidence that an accumulator is likely to win. Calculate the downside as the full stake and only use money you can afford to lose.",
        ],
        bullets: [
          "Combined decimal odds = product of all leg prices",
          "Potential return = stake × combined decimal odds",
          "Potential profit = potential return − stake",
        ],
      },
      {
        heading: "Check bookmaker rules before relying on the total",
        paragraphs: [
          "Our calculator assumes standard decimal multiplication with no voids, bonuses, cash-out adjustments or special rules. Confirm those terms with the bookmaker; the calculator does not place a bet or recommend a selection.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do all accumulator legs have to win?",
        answer:
          "Under standard accumulator rules, yes. Bookmaker rules for voids, pushes and special markets can alter settlement.",
      },
      {
        question: "Does the calculator include accumulator bonuses?",
        answer:
          "No. It shows standard mathematical returns only; any bookmaker bonus must be checked separately.",
      },
    ],
  },
  {
    slug: "implied-vs-estimated-probability",
    title: "Implied probability versus your own estimate",
    description:
      "Understand the difference between a price-implied percentage and an independently estimated probability without claiming an edge.",
    keywords: [
      "implied probability",
      "estimated probability",
      "value betting",
      "bookmaker margin",
    ],
    readingTime: "7 min read",
    hubSlugs: ["premier-league", "nfl", "nba"],
    calculatorPath: "/calculators/odds-converter",
    sections: [
      {
        heading: "Two percentages can answer different questions",
        paragraphs: [
          "Price-implied probability is calculated directly from available odds. An estimated probability comes from a separate model or judgment. Keeping those sources separate prevents a bookmaker's price from being quietly relabelled as your own forecast.",
          "If your estimate is higher than the implied percentage, the arithmetic may suggest value under your assumptions. It does not prove that your estimate is correct or that a profit is guaranteed.",
        ],
      },
      {
        heading: "Account for margin and uncertainty",
        paragraphs: [
          "Sum the implied probabilities for every mutually exclusive outcome in a market. A total above 100% often indicates margin, although market structure and settlement rules also matter. Removing margin requires a stated method; simply normalising prices is one assumption, not a universal truth.",
          "Estimate uncertainty as well as a central percentage. Small samples, unknown lineups and model error can make an apparent edge fragile.",
        ],
        bullets: [
          "Label whether each percentage comes from a price or a model",
          "State the market and timestamp used",
          "Avoid staking more because an unvalidated model appears confident",
        ],
      },
      {
        heading: "Keep a decision record",
        paragraphs: [
          "Record the price, your estimated probability, the evidence available and the result later. Reviewing the process over a meaningful sample is more informative than remembering only winning selections.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is a positive theoretical edge a guaranteed profit?",
        answer:
          "No. It depends on the accuracy of your estimate, market rules, price availability and natural variance.",
      },
      {
        question: "Why can implied probabilities exceed 100%?",
        answer:
          "Bookmaker margin is a common reason when summing all outcomes in the same market.",
      },
    ],
  },
  {
    slug: "premier-league-preview-checklist",
    title: "Premier League match-preview checklist",
    description:
      "A practical checklist for writing a sourced Premier League preview with verified fixtures, market context and clear uncertainty.",
    keywords: [
      "Premier League preview",
      "football preview checklist",
      "match analysis",
      "Premier League research",
    ],
    readingTime: "6 min read",
    hubSlugs: ["premier-league"],
    sections: [
      {
        heading: "Verify before interpreting",
        paragraphs: [
          "Confirm the fixture against the league or another reliable schedule, including the kickoff timezone and venue. Check current team news near publication and record the time of any market price you quote.",
          "Do not fill an empty form, injury or statistics field with a plausible-looking number. An explicit unavailable label is more useful than fabricated precision.",
        ],
        bullets: [
          "Fixture and kickoff source",
          "Venue and competition",
          "Confirmed availability",
          "Market, bookmaker and timestamp",
          "Separate source links for factual claims",
        ],
      },
      {
        heading: "Write analysis that can be challenged",
        paragraphs: [
          "Turn each opinion into a testable matchup question. Instead of saying a team will dominate, explain which tactical or personnel factor leads to that opinion and what evidence would change it.",
          "Distinguish a market favourite from your own selection. If no independent estimate supports a pick, say that the page is context rather than a recommendation.",
        ],
      },
      {
        heading: "Publish a useful conclusion",
        paragraphs: [
          "Summarise the strongest verified context, the main uncertainty and the current price implication. Avoid certain language, and link to the odds converter when readers need to inspect the probability arithmetic.",
        ],
      },
    ],
    faqs: [
      {
        question: "Should a preview always include a pick?",
        answer:
          "No. A sourced matchup analysis can be useful without recommending a bet.",
      },
      {
        question: "How current should quoted odds be?",
        answer:
          "Label the bookmaker and timestamp, and recheck the live price before making any decision.",
      },
    ],
  },
  {
    slug: "nfl-matchup-research",
    title: "NFL matchup research beyond the win-loss record",
    description:
      "A weekly framework for evaluating NFL availability, matchups, game script and market context without invented statistics.",
    keywords: [
      "NFL matchup research",
      "NFL analysis",
      "NFL injuries",
      "NFL betting guide",
    ],
    readingTime: "7 min read",
    hubSlugs: ["nfl"],
    sections: [
      {
        heading: "Start with availability and role",
        paragraphs: [
          "Check official injury designations and likely player roles rather than relying only on a team's overall record. Confirm whether a player is ruled out, questionable or merely managing a minor issue before treating availability as a fact.",
          "Consider how a missing player's role affects the matchup. The name alone does not quantify the impact, and no universal points adjustment should be invented.",
        ],
      },
      {
        heading: "Frame the likely game script",
        paragraphs: [
          "Think through how the teams may approach early downs, passing situations and late-game score pressure. These are scenarios to test, not certainties. Review reliable situational statistics when available and label the sample used.",
          "Then compare that framework with the moneyline, spread and total. Each market can imply a different matchup story.",
        ],
        bullets: [
          "Official availability source and check time",
          "Relevant matchup or situational sample",
          "Alternative game-script scenario",
          "Current market and settlement rules",
        ],
      },
      {
        heading: "Review the decision after the game",
        paragraphs: [
          "Record whether the evidence was accurate separately from whether the selection won. A correct result can follow flawed reasoning, and a losing result does not automatically validate every pre-game concern.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is an NFL team's record enough for a preview?",
        answer:
          "No. Availability, opponent context, game situation and current market information add necessary context.",
      },
      {
        question: "Should I assign a fixed value to every injury?",
        answer:
          "No. Impact depends on role, replacement, opponent and matchup; a universal adjustment would be invented.",
      },
    ],
  },
  {
    slug: "nba-schedule-context",
    title: "NBA schedule, rest and matchup context",
    description:
      "Learn how to research NBA back-to-backs, travel, workload and totals without applying invented fatigue adjustments.",
    keywords: [
      "NBA schedule analysis",
      "NBA back to back",
      "NBA totals",
      "basketball rest research",
    ],
    readingTime: "6 min read",
    hubSlugs: ["nba"],
    sections: [
      {
        heading: "Verify the specific schedule",
        paragraphs: [
          "Record the dates, venues and travel required for the teams involved. A back-to-back label alone does not measure fatigue, and a rest advantage on paper does not establish how players will perform.",
          "Check actual recent minutes and confirmed availability where reliable data exists. Leave the field unavailable when the source does not provide it.",
        ],
      },
      {
        heading: "Connect context to the market question",
        paragraphs: [
          "For a total, consider pace and shooting variance as scenarios rather than fixed adjustments. For a spread, consider whether the proposed margin already reflects the schedule information.",
          "The key question is what is not yet reflected in the current price, not whether a simple narrative sounds persuasive.",
        ],
        bullets: [
          "Verified schedule and travel",
          "Confirmed availability and recent workload",
          "Current total or spread",
          "Bookmaker overtime and settlement rules",
        ],
      },
      {
        heading: "Avoid a universal fatigue formula",
        paragraphs: [
          "Do not subtract an invented number of points for every back-to-back. Team depth, player role, travel and opponent style vary too much for a universal adjustment without a validated model.",
        ],
      },
    ],
    faqs: [
      {
        question:
          "Does a back-to-back automatically make an under more likely?",
        answer:
          "No. The effect varies by team, players, pace and market, and the current line may already reflect the schedule.",
      },
      {
        question: "What schedule facts should be sourced?",
        answer:
          "Dates, venues, travel, confirmed availability and reliable recent workload should each have a source.",
      },
    ],
  },
  {
    slug: "bankroll-records-responsible-play",
    title: "Bankroll records and responsible play",
    description:
      "Build a simple decision log, understand variance and set practical limits before using any sports betting calculator.",
    keywords: [
      "bankroll management",
      "betting records",
      "responsible gambling",
      "loss limits",
    ],
    readingTime: "5 min read",
    hubSlugs: ["premier-league", "nfl", "nba"],
    sections: [
      {
        heading: "Separate entertainment spending from essential money",
        paragraphs: [
          "Only use discretionary money you can afford to lose. Set a fixed spending limit before looking at odds, and do not increase it to recover losses. Calculators show arithmetic; they do not make a stake affordable or sensible.",
          "If betting stops being enjoyable or begins affecting essential spending, relationships or wellbeing, step away and seek appropriate local support.",
        ],
      },
      {
        heading: "Keep a decision and results log",
        paragraphs: [
          "Record the date, market, price, stake, evidence used and closing result. Also record your reasoning and confidence so you can review calibration rather than only profit and loss.",
          "Evaluate a meaningful sample instead of reacting to one win or loss. Short-term variance can dominate a small sample even when a process is sound.",
        ],
        bullets: [
          "Set deposit, loss and time limits before playing",
          "Never chase losses with a larger stake",
          "Track decisions as well as outcomes",
          "Take breaks and seek help when control becomes difficult",
        ],
      },
      {
        heading: "Use tools within their limits",
        paragraphs: [
          "An odds converter cannot validate a probability, and an accumulator calculator cannot reduce the number of legs that must win. Use them to understand the numbers, not to justify exceeding your limits.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can a staking calculator prevent losses?",
        answer:
          "No. No calculator removes sporting uncertainty or guarantees a profitable outcome.",
      },
      {
        question: "What should a betting record include?",
        answer:
          "Include the price, stake, market, reasoning, evidence and result so the decision process can be reviewed.",
      },
    ],
  },
];

export const MATCH_PREVIEWS: readonly MatchPreview[] = [
  {
    slug: "arsenal-manchester-united-2026-12-20",
    title: "Arsenal vs Manchester United: Premier League preview",
    description:
      "A sourced preview of Arsenal vs Manchester United on 20 December 2026, with verified fixture details and time-checked market context.",
    keywords: [
      "Arsenal vs Manchester United",
      "Arsenal Manchester United preview",
      "Premier League 20 December 2026",
    ],
    publishedDate: "2026-12-18",
    competition: "Premier League",
    leagueSlug: "premier-league",
    espnLeaguePath: "soccer/eng.1",
    espnEventId: 401879204,
    homeTeam: "Arsenal",
    awayTeam: "Manchester United",
    kickoff: "2026-12-20T16:30:00Z",
    venue: "Emirates Stadium, London",
    marketProvider: "DraftKings prices displayed on ESPN",
    marketSelection: "Arsenal",
    marketAmerican: -270,
    totalLine: 3.5,
    marketCheckedDate: "2026-12-18",
    statusNote:
      "Pre-match editorial published on 18 December 2026. Later team news, price movements and the result are not included or inferred.",
    sections: [
      {
        heading: "Verified fixture and market snapshot",
        paragraphs: [
          "The Premier League's December fixture amendments list Arsenal v Manchester United at 16:30 GMT on Sunday 20 December. ESPN's schedule lists Emirates Stadium and identifies the event as 401879204. These are the fixture facts used in this preview.",
          "When checked on 18 December, ESPN's schedule displayed a DraftKings Arsenal moneyline of −270 and a 3.5 total line. Prices can move or be withdrawn. The total is a market line, not a predicted exact score.",
        ],
        bullets: [
          "Competition: Premier League",
          "Kickoff: 20 December 2026 at 16:30 UTC",
          "Venue: Emirates Stadium, London",
          "Time-checked price: Arsenal −270; total line 3.5",
        ],
      },
      {
        heading: "What the short price does—and does not—say",
        paragraphs: [
          "American odds of −270 convert to approximately 1.3704 in decimal format and a 73.0% implied probability. That is the arithmetic of the quoted price, including whatever margin is present; it is not ScorePredicted's independent win forecast.",
          "The short price leaves less potential return per unit staked than a larger underdog price. It does not remove the possibility of a draw or an away win, and the full current market should be checked before drawing any conclusion.",
        ],
      },
      {
        heading: "Three matchup questions for the preview",
        paragraphs: [
          "Without inventing unavailable form or injury figures, the useful analytical work is to frame questions that verified team news can answer later:",
        ],
        bullets: [
          "Can Arsenal establish sustained attacking territory, and how might Manchester United respond out of possession?",
          "Which players are confirmed available, and do any lineup changes alter the market's pre-match assumptions?",
          "Does the current 3.5 total still reflect the likely game state after the latest team news and price movement?",
        ],
      },
      {
        heading: "Editorial conclusion",
        paragraphs: [
          "The verified market snapshot makes Arsenal the favourite in the quoted moneyline, but this page deliberately makes no bet recommendation. Recheck confirmed lineups, the full current market and settlement rules before deciding whether the price offers acceptable risk.",
          "This preview remains in the collection as a dated example of the reusable template: verified facts, labelled market arithmetic, explicit uncertainty and linked sources. It is not updated automatically and does not claim a later result.",
        ],
      },
    ],
    sources: [
      {
        label: "Premier League — December fixture amendments",
        url: "https://www.premierleague.com/en/news/4743152/fixture-amendments-for-premier-league-matches-in-december",
        note: "Official listing for the 20 December kickoff at 16:30 GMT; fixtures remain subject to change.",
      },
      {
        label: "ESPN — Premier League schedule, event 401879204",
        url: "https://www.espn.com/soccer/schedule/_/league/eng.1",
        note: "The schedule row supplied event identity, venue and DraftKings market information when checked on 18 December 2026; its display timezone was not stated.",
      },
    ],
    faqs: [
      {
        question:
          "Is the 73% figure ScorePredicted's predicted Arsenal win rate?",
        answer:
          "No. It is the approximate probability implied by the time-checked −270 market price, not an independent ScorePredicted forecast.",
      },
      {
        question: "Does this preview include the final result?",
        answer:
          "No. It is a dated pre-match example and does not infer or automatically append a result.",
      },
    ],
  },
];

export function findLeagueHub(slug: string | undefined): LeagueHub | undefined {
  return LEAGUE_HUBS.find((hub) => hub.slug === slug);
}

export function findFocusGuide(
  slug: string | undefined,
): FocusGuide | undefined {
  return FOCUSED_GUIDES.find((guide) => guide.slug === slug);
}

export function findMatchPreview(
  slug: string | undefined,
): MatchPreview | undefined {
  return MATCH_PREVIEWS.find((preview) => preview.slug === slug);
}
