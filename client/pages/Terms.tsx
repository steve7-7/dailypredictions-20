import { Hero3DSlider } from "@/components/Hero3DSlider";
import { useSEO } from "@/hooks/useSEO";

// Last editorial revision, rather than a date that changes on every build.
const LAST_UPDATED = "2026-12-17";

export default function Terms() {
  useSEO({
    title: "Terms of Service | ScorePredicted",
    description:
      "Read the ScorePredicted terms of service, platform rules and responsible betting guidance.",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/terms",
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* 3D Hero Slider */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Hero3DSlider
          slides={[
            {
              id: 1,
              image:
                "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&h=500&fit=crop",
              title: "Terms of Service",
              description: "Understand our usage policies",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&h=500&fit=crop",
              title: "Fair Usage",
              description: "Guidelines for responsible platform use",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&h=500&fit=crop",
              title: "Legal Terms",
              description: "Complete terms and conditions",
            },
          ]}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
        <p className="text-muted-foreground mb-8">
          Last updated:{" "}
          <time dateTime={LAST_UPDATED}>17 December 2026</time>
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">
              1. Acceptance of Terms
            </h2>
            <p className="text-muted-foreground">
              By accessing and using Daily Predictions, you accept and agree to
              be bound by the terms and provision of this agreement. If you do
              not agree to abide by the above, please do not use this service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. Use License</h2>
            <p className="text-muted-foreground mb-4">
              Permission is granted to temporarily download one copy of the
              materials (information or software) on Daily Predictions for
              personal, non-commercial transitory viewing only. This is the
              grant of a license, not a transfer of title, and under this
              license you may not:
            </p>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              <li>Modify or copy the materials</li>
              <li>
                Use the materials for any commercial purpose or for any public
                display
              </li>
              <li>
                Attempt to decompile or reverse engineer any software contained
                on the service
              </li>
              <li>
                Remove any copyright or other proprietary notations from the
                materials
              </li>
              <li>
                Transfer the materials to another person or "mirror" the
                materials on any other server
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. Disclaimer</h2>
            <p className="text-muted-foreground">
              The materials on Daily Predictions are provided on an 'as is'
              basis. Daily Predictions makes no warranties, expressed or
              implied, and hereby disclaims and negates all other warranties
              including, without limitation, implied warranties or conditions of
              merchantability, fitness for a particular purpose, or
              non-infringement of intellectual property or other violation of
              rights.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              4. Predictions Disclaimer
            </h2>
            <p className="text-muted-foreground">
              Sports predictions provided by Daily Predictions are for
              entertainment and informational purposes only. They do not
              constitute financial advice or guarantees of future outcomes. Past
              performance does not guarantee future results. Users should
              conduct their own research and make decisions at their own risk.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              5. Limitations of Liability
            </h2>
            <p className="text-muted-foreground">
              In no event shall Daily Predictions or its suppliers be liable for
              any damages (including, without limitation, damages for loss of
              data or profit, or due to business interruption) arising out of
              the use or inability to use the materials on Daily Predictions.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              6. Accuracy of Materials
            </h2>
            <p className="text-muted-foreground">
              The materials appearing on Daily Predictions could include
              technical, typographical, or photographic errors. Daily
              Predictions does not warrant that any of the materials on our
              website are accurate, complete, or current. Daily Predictions may
              make changes to the materials contained on our website at any time
              without notice.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. Links</h2>
            <p className="text-muted-foreground">
              Daily Predictions has not reviewed all of the sites linked to our
              website and is not responsible for the contents of any such linked
              site. The inclusion of any link does not imply endorsement by
              Daily Predictions of the site. Use of any such linked website is
              at the user's own risk.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">8. Modifications</h2>
            <p className="text-muted-foreground">
              Daily Predictions may revise these terms of service for our
              website at any time without notice. By using this website, you are
              agreeing to be bound by the then current version of these terms of
              service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">9. Contact Us</h2>
            <p className="text-muted-foreground">
              If you have questions about these Terms of Service, please contact
              us at support@dailypredictions.com
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
