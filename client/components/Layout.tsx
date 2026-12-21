import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Breadcrumb } from "./Breadcrumb";
import { SidebarProvider, SidebarTrigger } from "./ui/sidebar";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <SidebarProvider>
      {/* Flex row so the sidebar's in-flow spacer sits beside <main> instead of
          pushing all page content below a full-viewport-height block. */}
      <div className="flex min-h-screen min-w-0 flex-1 bg-[#070d18] text-slate-100">
        <Sidebar />
        <main className="min-h-screen min-w-0 flex-1 overflow-x-hidden">
          <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070d18]/90 backdrop-blur-xl">
            <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-10">
              <div className="flex items-center gap-3">
                {/* Visible at every breakpoint: on mobile this is the only
                    sidebar trigger (it used to float over the logo). */}
                <SidebarTrigger
                  className="border-slate-700 text-slate-300"
                  aria-label="Toggle navigation"
                />
                <Link
                  to="/"
                  className="font-display text-base font-bold tracking-tight text-white md:hidden"
                >
                  Score<span className="text-emerald-300">Predicted</span>
                </Link>
              </div>
              <div className="flex items-center gap-2 sm:gap-4">
                <Link
                  to="/stats"
                  className="hidden text-sm font-medium text-slate-400 transition-colors hover:text-white sm:block"
                >
                  Our record
                </Link>
                <Link
                  to="/live"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-300 sm:px-4 sm:text-sm"
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-950" />{" "}
                  Live scores
                </Link>
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
            <Breadcrumb />
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
