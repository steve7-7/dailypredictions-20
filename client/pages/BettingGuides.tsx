import { Hero3DSlider } from "@/components/Hero3DSlider";
import { useSEO } from "@/hooks/useSEO";

export default function BettingGuides() {
  useSEO({
    title: "Betting Guides - ScorePredicted | Learn Sports Betting Strategies",
    description:
      "Comprehensive betting guides covering odds, strategies, bankroll management, and responsible gambling practices.",
    keywords:
      "betting guides, sports betting, betting tips, odds explained, betting strategies",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/betting-guides",
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* 3D Hero Slider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Hero3DSlider
          slides={[
            {
              id: 1,
              image:
                "https://images.unsplash.com/photo-1573865526894-10342240b00f?w=1200&h=500&fit=crop",
              title: "Betting Guides",
              description: "Master the fundamentals of sports betting",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1517457373614-b7152f800fd1?w=1200&h=500&fit=crop",
              title: "Risk Management",
              description: "Learn how to manage your betting bankroll wisely",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1516321318423-f06c6aff5ca3?w=1200&h=500&fit=crop",
              title: "Winning Strategies",
              description: "Discover proven strategies for consistent returns",
            },
          ]}
        />
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-400/10 border border-blue-400/20 mb-4">
            <span className="text-sm font-medium text-blue-400">
              Betting Education
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-3">
            Betting Guides
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl">
            Learn the fundamentals of sports betting and improve your prediction
            skills with our comprehensive guides.
          </p>
        </div>

        <div className="space-y-12">
          <section>
            <h2 className="text-2xl font-semibold mb-4 text-white">
              Getting Started with Sports Betting
            </h2>
            <div className="space-y-4 text-slate-300">
              <p>
                Sports betting can be an exciting way to engage with your
                favorite sports. Before you start, it's important to understand
                the basics and develop a responsible approach.
              </p>
              <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-lg">
                <h3 className="font-semibold text-white mb-3">
                  Key Principles:
                </h3>
                <ul className="list-disc list-inside space-y-2">
                  <li>Only bet money you can afford to lose</li>
                  <li>Set and stick to a budget</li>
                  <li>Understand the odds and how they work</li>
                  <li>Research teams and players before placing bets</li>
                  <li>Keep records of your bets and results</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-white">
              Understanding Betting Odds
            </h2>
            <div className="space-y-4 text-slate-300">
              <p>
                Odds represent the probability of an outcome and determine how
                much you can win. There are three main formats: decimal,
                fractional, and American.
              </p>
              <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-lg space-y-4">
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    Decimal Odds
                  </h3>
                  <p>
                    Common in Europe and Australia. Multiply your stake by the
                    decimal number to calculate potential winnings. Example:
                    2.50 odds on a $10 bet = $25 total return.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    Fractional Odds
                  </h3>
                  <p>
                    Common in the UK. Shows the profit relative to stake.
                    Example: 3/1 odds means $3 profit for every $1 wagered.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    American Odds
                  </h3>
                  <p>
                    Used primarily in the US. Positive numbers show profit on
                    $100 bet, negative numbers show amount needed to win $100.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-white">
              Common Betting Types
            </h2>
            <div className="space-y-4 text-slate-300">
              <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-lg space-y-4">
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    Moneyline Bets
                  </h3>
                  <p>
                    Bet on which team will win the match. The simplest form of
                    sports betting.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">Spread Bets</h3>
                  <p>
                    Bet on the margin of victory. The favorite must win by more
                    than the spread, while the underdog can lose by less than
                    the spread.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    Over/Under Bets
                  </h3>
                  <p>
                    Bet on the total number of points/goals scored by both teams
                    combined.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    Accumulator Bets
                  </h3>
                  <p>
                    Combine multiple bets into one. All selections must win for
                    the bet to pay out, but potential returns are much higher.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-white">
              Bankroll Management
            </h2>
            <div className="space-y-4 text-slate-300">
              <p>
                Proper bankroll management is essential for long-term success in
                sports betting. It helps you protect your funds and minimize
                losses during inevitable losing streaks.
              </p>
              <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-lg space-y-4">
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    The Kelly Criterion
                  </h3>
                  <p>
                    A mathematical formula to determine the optimal stake size
                    based on the probability of winning and the odds offered.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">
                    Unit Betting
                  </h3>
                  <p>
                    Define a "unit" as a fixed percentage of your bankroll
                    (typically 1-5%) and bet in multiples of this unit.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">Loss Limits</h3>
                  <p>
                    Set a daily, weekly, or monthly loss limit and stop betting
                    once you reach it, regardless of how tempting upcoming bets
                    may seem.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-white">
              Research and Analysis
            </h2>
            <div className="space-y-4 text-slate-300">
              <p>
                Successful bettors base their decisions on thorough research and
                analysis, not gut feelings or emotions.
              </p>
              <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-lg">
                <h3 className="font-semibold text-white mb-3">
                  What to Research:
                </h3>
                <ul className="list-disc list-inside space-y-2">
                  <li>Team form and recent results</li>
                  <li>Injuries and player availability</li>
                  <li>Head-to-head records</li>
                  <li>Home and away performance</li>
                  <li>Weather and playing conditions</li>
                  <li>Expert opinions and analysis</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4 text-white">
              Responsible Betting
            </h2>
            <div className="space-y-4 text-slate-300">
              <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-lg border-l-4 border-blue-400 space-y-4">
                <p className="font-semibold text-white">
                  Sports betting should be enjoyable and entertaining. Always
                  bet responsibly.
                </p>
                <ul className="list-disc list-inside space-y-2">
                  <li>Never bet more than you can afford to lose</li>
                  <li>Don't chase losses with bigger bets</li>
                  <li>Take regular breaks from betting</li>
                  <li>Avoid betting when under the influence</li>
                  <li>Seek help if you think you have a gambling problem</li>
                </ul>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
