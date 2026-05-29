import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Breadcrumb } from "./Breadcrumb";
import { SidebarProvider } from "./ui/sidebar";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-gradient-to-br from-[#0a0f19] via-[#0f1520] to-[#070b14]">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6">
          <Breadcrumb />
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
