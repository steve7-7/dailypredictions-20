import { Hero3DSlider } from "@/components/Hero3DSlider";
import { useSEO } from "@/hooks/useSEO";

// Last editorial revision, rather than a date that changes on every build.
const LAST_UPDATED = "2026-12-17";

export default function Privacy() {
  useSEO({
    title: "Privacy Policy | ScorePredicted",
    description:
      "Read the ScorePredicted privacy policy and learn how site data and preferences are handled.",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/privacy",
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
              title: "Privacy Policy",
              description: "Your data protection is our priority",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&h=500&fit=crop",
              title: "Secure Platform",
              description: "Industry-standard encryption and protection",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1569163139394-de4798aa62b3?w=1200&h=500&fit=crop",
              title: "Transparent Practices",
              description: "Clear and honest data policies",
            },
          ]}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">
          Last updated:{" "}
          <time dateTime={LAST_UPDATED}>17 December 2026</time>
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Introduction</h2>
            <p className="text-muted-foreground">
              Daily Predictions ("we," "us," "our," or "Company") operates the
              Daily Predictions website and service. This page informs you of
              our policies regarding the collection, use, and disclosure of
              personal data when you use our service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              2. Information Collection
            </h2>
            <p className="text-muted-foreground mb-4">
              We collect information you provide directly to us, such as when
              you:
            </p>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              <li>Create an account or use our service</li>
              <li>Contact us with inquiries or feedback</li>
              <li>Subscribe to our notifications</li>
              <li>Interact with our platform</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              3. Use of Information
            </h2>
            <p className="text-muted-foreground">
              We use the collected information to provide, maintain, and improve
              our service, send you service-related announcements, and respond
              to your inquiries. We do not sell, trade, or rent your personal
              information to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. Security</h2>
            <p className="text-muted-foreground">
              We implement appropriate technical and organizational measures to
              protect your personal information against unauthorized access,
              alteration, disclosure, or destruction.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. Cookies</h2>
            <p className="text-muted-foreground">
              Our service uses cookies to enhance user experience. You can
              control cookie settings through your browser preferences.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">
              6. Changes to This Privacy Policy
            </h2>
            <p className="text-muted-foreground">
              We may update our Privacy Policy from time to time. We will notify
              you of any changes by posting the new Privacy Policy on this page
              and updating the "Last updated" date at the top.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. Contact Us</h2>
            <p className="text-muted-foreground">
              If you have questions about this Privacy Policy, please contact us
              at support@dailypredictions.com
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
