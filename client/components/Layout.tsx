import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Breadcrumb } from "./Breadcrumb";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f19] via-[#0f1520] to-[#070b14]">
      <Sidebar />
      <main className="md:ml-[270px] p-4 md:p-6">
        <Breadcrumb />
        {children}
      </main>
    </div>
  );
}
