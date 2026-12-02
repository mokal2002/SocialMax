import { NAVIGATION_ITEMS } from "@socialmax/shared";
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  PenSquare,
  Settings,
  Share2,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import { Sheet, SheetContent } from "../ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

const NAV_ICON_MAP: Record<(typeof NAVIGATION_ITEMS)[number]["id"], LucideIcon> = {
  overview: LayoutDashboard,
  accounts: Share2,
  composer: PenSquare,
  "ai-studio": Sparkles,
  calendar: CalendarDays,
  media: FolderOpen,
  inbox: Inbox,
  analytics: BarChart3,
  automations: Workflow,
  settings: Settings,
};

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarNavContent({
  collapsed,
  onNavigate,
  onToggleCollapse,
  showCollapseToggle,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  showCollapseToggle?: boolean;
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
          collapsed ? "justify-center px-2" : "justify-between",
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground shadow-xs">
            SM
          </div>
          {!collapsed ? (
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight">SocialMax</div>
              <div className="truncate text-[11px] text-muted-foreground">Social Command</div>
            </div>
          ) : null}
        </div>
        {showCollapseToggle && !collapsed && onToggleCollapse ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="h-7 w-7 text-muted-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        ) : null}
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto p-2.5">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = NAV_ICON_MAP[item.id];
          const isAi = item.id === "ai-studio";

          const link = (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === "/"}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "group flex items-center rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  collapsed ? "justify-center" : "justify-between",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={cn("h-4 w-4 shrink-0", isAi && "text-primary")}
                  aria-hidden="true"
                />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </span>
              {!collapsed && isAi ? (
                <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                  AI
                </Badge>
              ) : null}
            </NavLink>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.id} delayDuration={150}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }

          return link;
        })}
      </nav>

      {showCollapseToggle && collapsed && onToggleCollapse ? (
        <>
          <Separator />
          <div className="flex justify-center p-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 lg:block",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className="sticky top-0 h-dvh">
          <SidebarNavContent
            collapsed={collapsed}
            onToggleCollapse={onToggleCollapse}
            showCollapseToggle
          />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => (!open ? onCloseMobile() : undefined)}>
        <SheetContent side="left" id="mobile-nav-drawer" className="p-0">
          <SidebarNavContent collapsed={false} onNavigate={onCloseMobile} />
        </SheetContent>
      </Sheet>
    </>
  );
}
