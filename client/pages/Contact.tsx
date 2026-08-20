import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Hero3DSlider } from "@/components/Hero3DSlider";
import { useSEO } from "@/hooks/useSEO";

export default function Contact() {
  useSEO({
    title: "Contact ScorePredicted",
    description:
      "Contact the ScorePredicted team with questions, feedback or partnership enquiries.",
    canonicalUrl: "https://dailyfreepredictions.hyper.co.ke/contact",
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setFormData({ name: "", email: "", subject: "", message: "" });
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* 3D Hero Slider */}
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Hero3DSlider
          slides={[
            {
              id: 1,
              image:
                "https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&h=500&fit=crop",
              title: "Contact Us",
              description: "Get in touch with our support team",
            },
            {
              id: 2,
              image:
                "https://images.unsplash.com/photo-1517457373614-b7152f800fd1?w=1200&h=500&fit=crop",
              title: "We're Here to Help",
              description: "Quick response to your questions and feedback",
            },
            {
              id: 3,
              image:
                "https://images.unsplash.com/photo-1516321318423-f06c6aff5ca3?w=1200&h=500&fit=crop",
              title: "Feedback Welcome",
              description: "Help us improve your experience",
            },
          ]}
        />
      </div>

      <div className="max-w-2xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold mb-8">Contact Us</h1>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">Get In Touch</h2>
            <p className="text-muted-foreground mb-6">
              Have questions, feedback, or suggestions? We'd love to hear from
              you. Fill out the form below and we'll get back to you as soon as
              possible.
            </p>

            {submitted && (
              <div
                role="status"
                aria-live="polite"
                className="mb-6 rounded-lg border border-primary bg-primary/10 p-4 text-primary"
              >
                Thank you for your message! We'll be in touch soon.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-sm font-medium"
                >
                  Name
                </label>
                <Input
                  type="text"
                  id="contact-name"
                  name="name"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your name"
                  required
                  className="w-full"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email
                </label>
                <Input
                  type="email"
                  id="contact-email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="your@email.com"
                  required
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Subject
                </label>
                <Input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="How can we help?"
                  required
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Message
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Your message..."
                  required
                  rows={6}
                  className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <Button type="submit" className="w-full">
                Send Message
              </Button>
            </form>
          </section>

          <section className="pt-8 border-t border-border">
            <h3 className="text-xl font-semibold mb-4">
              Other Ways to Reach Us
            </h3>
            <div className="space-y-2 text-muted-foreground">
              <p>Email: support@dailypredictions.com</p>
              <p>Response time: Within 24-48 hours</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
