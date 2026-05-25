import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";

export function Sidebar() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { href: "/", label: "🏠 Today's Predictions", icon: "🏠" },
    { href: "/stats", label: "📈 Stats", icon: "📈" },
    { href: "/past-predictions", label: "📊 History", icon: "📊" },
    { href: "/live", label: "⚡ Live Matches", icon: "⚡" },
    { href: "/accumulators", label: "🏆 Accumulators", icon: "🏆" },
    { href: "/news", label: "📰 News", icon: "📰" },
    { href: "/betting-guides", label: "📚 Guides", icon: "📚" },
  ];

  const isActive = (href: string) => location.pathname === href;

  // Desktop sidebar
  const desktopSidebar = (
    <aside className="hidden md:flex w-[270px] bg-[#070b14] border-r border-gray-800 p-6 flex-col justify-between fixed h-screen left-0 top-0 z-50">
      <div>
        {/* LOGO */}
        <div className="flex items-center gap-3 mb-12">
          <div className="text-4xl font-black text-[#39ff14]">⚽</div>
          <h1 className="text-xl font-bold text-white">ScorePredicted</h1>
        </div>

        {/* MENU */}
        <div className="space-y-3">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={`flex items-center gap-3 p-4 rounded-2xl transition-all duration-300 ${
                isActive(item.href)
                  ? "bg-[#39ff14]/15 border-l-4 border-[#39ff14] text-[#39ff14] font-semibold"
                  : "text-gray-400 hover:bg-[#39ff14]/8 hover:text-gray-200"
              }`}
            >
              <span>{item.icon}</span>
              <span className="text-sm">{item.label.split(" ").slice(1).join(" ")}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* BONUS CARD */}
      <div className="bg-gradient-to-br from-[#39ff14]/20 to-black p-5 rounded-3xl border border-[#39ff14]/20 neon-border">
        <p className="text-white font-semibold text-lg">Bonus</p>
        <p className="text-gray-400 text-sm mt-1">100% up to 1,000</p>
        <button className="mt-4 w-full bg-[#39ff14] hover:bg-[#39ff14]/90 text-black font-bold px-5 py-2 rounded-full transition-colors">
          Get Started
        </button>
      </div>
    </aside>
  );

  // Mobile menu button
  const mobileMenuButton = (
    <button
      onClick={() => setIsOpen(!isOpen)}
      className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-[#39ff14]/10 border border-[#39ff14]/20 text-[#39ff14] hover:bg-[#39ff14]/20 transition-colors"
    >
      {isOpen ? <X size={24} /> : <Menu size={24} />}
    </button>
  );

  // Mobile sidebar
  const mobileSidebar = (
    <div
      className={`fixed inset-0 z-40 md:hidden transition-opacity duration-300 ${
        isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => setIsOpen(false)}
      />
      <aside className="absolute left-0 top-0 h-screen w-[270px] bg-[#070b14] border-r border-gray-800 p-6 flex flex-col justify-between overflow-y-auto">
        <div>
          {/* LOGO */}
          <div className="flex items-center gap-3 mb-12">
            <div className="text-4xl font-black text-[#39ff14]">⚽</div>
            <h1 className="text-xl font-bold text-white">ScorePredicted</h1>
          </div>

          {/* MENU */}
          <div className="space-y-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 p-4 rounded-2xl transition-all duration-300 ${
                  isActive(item.href)
                    ? "bg-[#39ff14]/15 border-l-4 border-[#39ff14] text-[#39ff14] font-semibold"
                    : "text-gray-400 hover:bg-[#39ff14]/8 hover:text-gray-200"
                }`}
              >
                <span>{item.icon}</span>
                <span className="text-sm">{item.label.split(" ").slice(1).join(" ")}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* BONUS CARD */}
        <div className="bg-gradient-to-br from-[#39ff14]/20 to-black p-5 rounded-3xl border border-[#39ff14]/20 neon-border">
          <p className="text-white font-semibold text-lg">Bonus</p>
          <p className="text-gray-400 text-sm mt-1">100% up to 1,000</p>
          <button className="mt-4 w-full bg-[#39ff14] hover:bg-[#39ff14]/90 text-black font-bold px-5 py-2 rounded-full transition-colors">
            Get Started
          </button>
        </div>
      </aside>
    </div>
  );

  return (
    <>
      {desktopSidebar}
      {mobileMenuButton}
      {mobileSidebar}
    </>
  );
}
