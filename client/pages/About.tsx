export default function About() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold mb-8">About Daily Predictions</h1>
        
        <div className="space-y-6">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
            <p className="text-muted-foreground">
              Daily Predictions is dedicated to providing accurate, data-driven sports predictions and insights. Our platform helps enthusiasts and bettors make informed decisions through comprehensive analysis and historical tracking.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">What We Offer</h2>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              <li>Daily sports predictions across multiple leagues</li>
              <li>Real-time live scores and updates</li>
              <li>Detailed prediction history and statistics</li>
              <li>Accumulator predictions and tracking</li>
              <li>Comprehensive diagnostics and analysis</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Why Choose Us</h2>
            <p className="text-muted-foreground">
              Our platform combines advanced statistical models with expert analysis to deliver reliable predictions. We maintain transparent records of all predictions and outcomes, allowing you to verify our accuracy and make confidence-based decisions.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Disclaimer</h2>
            <p className="text-muted-foreground text-sm">
              Please note that sports predictions are not guaranteed outcomes. Always gamble responsibly and never bet more than you can afford to lose. Past performance does not guarantee future results.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
