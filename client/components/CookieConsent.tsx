import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(!localStorage.getItem("cookieConsent"));
  }, []);

  const saveChoice = (choice: "accepted" | "rejected") => {
    localStorage.setItem("cookieConsent", choice);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <aside
      className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-slate-700 bg-[#0b1220]/95 p-4 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-xl"
      role="dialog"
      aria-label="Cookie preferences"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">
            Your privacy matters
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            We use essential storage to remember your preferences and improve
            the site. Read our{" "}
            <Link
              to="/privacy"
              className="font-semibold text-emerald-300 underline-offset-2 hover:underline"
            >
              privacy policy
            </Link>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={() => saveChoice("rejected")}
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-800 hover:text-white"
          aria-label="Close cookie notice"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => saveChoice("rejected")}
          className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          Decline optional
        </button>
        <button
          type="button"
          onClick={() => saveChoice("accepted")}
          className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
        >
          Accept
        </button>
      </div>
    </aside>
  );
}
