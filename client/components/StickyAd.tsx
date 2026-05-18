import { useState, useEffect } from "react";
import { X } from "lucide-react";

interface Ad {
  text: string;
  link: string;
}

const ads: Ad[] = [
  {
    text: "🔥 Promote your business here",
    link: "https://example.com/ad1",
  },
  {
    text: "💼 Hire top freelancers today",
    link: "https://example.com/ad2",
  },
  {
    text: "🚀 Grow your brand with us",
    link: "https://example.com/ad3",
  },
];

export const StickyAd = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [currentAd, setCurrentAd] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentAd((prev) => (prev + 1) % ads.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (!isVisible) return null;

  const ad = ads[currentAd];

  return (
    <div className="fixed bottom-0 left-0 w-full bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-center gap-4 px-4 sm:px-6 py-3 z-50 shadow-2xl">
      <span className="text-xs opacity-70 font-medium">Sponsored</span>
      <a
        href={ad.link}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 font-semibold text-cyan-400 hover:text-cyan-300 transition-colors text-sm sm:text-base"
      >
        {ad.text}
      </a>
      <button
        onClick={() => setIsVisible(false)}
        className="flex-shrink-0 text-white hover:text-slate-300 transition-colors p-1"
        aria-label="Close ad"
      >
        <X size={20} />
      </button>
    </div>
  );
};
