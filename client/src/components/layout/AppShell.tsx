import type { HealthResponse } from "@socialmax/shared";
import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

interface AppShellProps {
  health?: HealthResponse;
  children: ReactNode;
}

const SIDEBAR_COLLAPSED_KEY = "socialmax-sidebar-collapsed";

export function AppShell({ health, children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
  });

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
  }, [collapsed]);

  return (
    <div className="bg-stitch-canvas flex min-h-dvh text-foreground">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} health={health} />
        <main className="w-full min-w-0 flex-1 px-4 pt-5 pb-6 md:px-[22px] md:pt-6 md:pb-8 lg:px-6 lg:pt-8 min-[1440px]:px-[30px] min-[1920px]:px-9">
          <div className="mx-auto w-full max-w-[1520px] min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
