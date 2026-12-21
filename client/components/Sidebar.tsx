import { Link, useLocation } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  CircleDot,
  Shield,
  CalendarDays,
  ChevronRight,
  History,
  Map,
  LayoutDashboard,
  Radio,
  Target,
  Trophy,
  Layers3,
  Calculator,
  FileText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Sidebar as UISidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "./ui/sidebar";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { href: "/", label: "Today's predictions", icon: LayoutDashboard },
  { href: "/sports-prediction", label: "Sports prediction", icon: Target },
  { href: "/basketball", label: "Basketball predictions", icon: CircleDot },
  { href: "/nfl", label: "NFL predictions", icon: Shield },
  { href: "/previous-results", label: "Previous results", icon: CheckCircle2 },
  { href: "/stats", label: "Performance stats", icon: BarChart3 },
  { href: "/past-predictions", label: "Prediction history", icon: History },
  { href: "/live", label: "Live matches", icon: Radio },
  { href: "/accumulators", label: "Accumulators", icon: Trophy },
  { href: "/news", label: "Sports news", icon: CalendarDays },
  { href: "/sitemap", label: "Site map", icon: Map },
  { href: "/leagues", label: "League hubs", icon: Layers3 },
  { href: "/betting-guides", label: "Betting guides", icon: BookOpen },
  { href: "/calculators", label: "Calculators", icon: Calculator },
  { href: "/match-previews", label: "Match previews", icon: FileText },
];

export function Sidebar() {
  const location = useLocation();
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";

  return (
    <>
      <UISidebar
        className="border-r border-slate-800/80 bg-[#0b1220]"
        style={
          {
            "--sidebar-background": "#0b1220",
            "--sidebar-foreground": "#f8fafc",
          } as React.CSSProperties
        }
      >
        <SidebarHeader className="border-0 px-5 pb-5 pt-6">
          <Link to="/" className="group flex items-center gap-3">
            <img
              src="/scorepredicted-logo.png"
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl shadow-[0_8px_24px_rgba(52,211,153,0.2)] transition-transform group-hover:scale-105"
              aria-hidden="true"
            />
            <div>
              <p className="font-display text-lg font-bold tracking-tight text-white">
                ScorePredicted
              </p>
              <p className="text-xs font-medium text-white">
                Data-led match insight
              </p>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent className="px-3 py-2">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white">
            Explore
          </p>
          <nav className="space-y-1" aria-label="Primary navigation">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = currentPath === href;
              return (
                <Link
                  key={href}
                  to={href}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${active ? "bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/20" : "text-white hover:bg-slate-800/70 hover:text-white"}`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon
                    className={`h-[18px] w-[18px] ${active ? "text-emerald-300" : "text-white group-hover:text-white"}`}
                  />
                  <span>{label}</span>
                  {active && <ChevronRight className="ml-auto h-4 w-4" />}
                </Link>
              );
            })}
          </nav>
        </SidebarContent>

        <SidebarFooter className="border-0 p-4">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-900/70 p-4">
            <p className="text-sm font-semibold text-white">
              Make smarter picks
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white">
              Review our methodology and historical results before you bet.
            </p>
            <Link
              to="/stats"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
            >
              View our record <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="px-1 pt-4 text-[11px] leading-relaxed text-white">
            18+ · Gamble responsibly. Predictions are not guarantees.
          </p>
        </SidebarFooter>
      </UISidebar>
    </>
  );
}
