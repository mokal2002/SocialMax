import type { HealthResponse } from "@socialmax/shared";
import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { ProductTour } from "../onboarding/ProductTour";

interface AppShellProps {
  health?: HealthResponse;
  children: ReactNode;
}

export function AppShell({ health, children }: AppShellProps) {
  return (
    <SidebarProvider
      defaultOpen
      style={
        { "--sidebar-width": "14rem", "--sidebar-width-icon": "3.5rem" } as React.CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-background">
        <TopBar health={health} />
        <main className="w-full min-w-0 flex-1 px-4 pt-5 pb-6 md:px-[22px] md:pt-6 md:pb-8 lg:px-6 lg:pt-8 min-[1440px]:px-[30px] min-[1920px]:px-9">
          <div className="mx-auto w-full max-w-[1520px] min-w-0">{children}</div>
        </main>
      </SidebarInset>
      <ProductTour />
    </SidebarProvider>
  );
}
