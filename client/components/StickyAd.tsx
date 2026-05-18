import { useState, useEffect } from "react";
import { X } from "lucide-react";

interface Ad {
  text: string;
  link: string;
  image?: string;
}

const ads: Ad[] = [
  {
    text: "🔥 Promote your business here",
    link: "https://example.com/ad1",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=300&h=80&fit=crop",
  },
  {
    text: "💼 Hire top freelancers today",
    link: "https://example.com/ad2",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=300&h=80&fit=crop",
  },
  {
    text: "🚀 Grow your brand with us",
    link: "https://example.com/ad3",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=300&h=80&fit=crop",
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
      <span className="text-xs opacity-70 font-medium hidden sm:inline">Sponsored</span>
      <a
        href={ad.link}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 flex items-center gap-3 hover:opacity-90 transition-opacity"
      >
        {ad.image && (
          <img
            src={ad.image}
            alt={ad.text}
            className="h-12 sm:h-16 w-auto object-cover rounded flex-shrink-0"
          />
        )}
        <span className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors text-sm sm:text-base">
          {ad.text}
        </span>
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
