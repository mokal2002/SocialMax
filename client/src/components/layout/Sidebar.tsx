import { NAVIGATION_ITEMS } from "@socialmax/shared";
import {
  BarChart3,
  CalendarDays,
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
import { Link, NavLink, useLocation } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/features/auth/useAuth";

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

const NAV_GROUPS: Array<{
  label: string;
  items: ReadonlyArray<(typeof NAVIGATION_ITEMS)[number]["id"]>;
}> = [
  { label: "Workspace", items: ["overview", "accounts"] },
  { label: "Create & Plan", items: ["composer", "ai-studio", "calendar", "media"] },
  { label: "Engage & Automate", items: ["inbox", "analytics", "automations"] },
  { label: "System", items: ["settings"] },
];

export function AppSidebar() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const { activeWorkspace } = useAuth();

  return (
    <ShadcnSidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="h-16 justify-center border-b border-sidebar-border px-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="SocialMax">
              <Link to="/" onClick={() => setOpenMobile(false)}>
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground shadow-xs">
                  SM
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold tracking-tight">SocialMax</span>
                  <span className="truncate text-[11px] text-muted-foreground">Social Command</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <nav aria-label="Primary navigation" className="flex flex-1 flex-col">
          {NAV_GROUPS.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((itemId) => {
                    const item = NAVIGATION_ITEMS.find((entry) => entry.id === itemId);
                    if (!item) return null;
                    const Icon = NAV_ICON_MAP[item.id];
                    const isActive =
                      item.path === "/" ? pathname === "/" : pathname.startsWith(item.path);
                    const isAi = item.id === "ai-studio";

                    const tourId =
                      item.id === "composer"
                        ? "nav-composer"
                        : item.id === "ai-studio"
                          ? "nav-ai-studio"
                          : undefined;

                    return (
                      <SidebarMenuItem key={item.id} data-tour={tourId}>
                        <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                          <NavLink
                            to={item.path}
                            end={item.path === "/"}
                            onClick={() => setOpenMobile(false)}
                          >
                            <Icon
                              className={isAi ? "text-primary" : undefined}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </NavLink>
                        </SidebarMenuButton>
                        {isAi ? (
                          <SidebarMenuBadge>
                            <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                              AI
                            </Badge>
                          </SidebarMenuBadge>
                        ) : null}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3 group-data-[collapsible=icon]:hidden">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-2.5 py-2 text-xs">
          <span className="truncate font-medium text-sidebar-foreground">
            {activeWorkspace?.name ?? "Workspace"}
          </span>
          <Badge variant="secondary" className="capitalize text-[10px]">
            {activeWorkspace?.role ?? "member"}
          </Badge>
        </div>
        <Button asChild size="sm" className="w-full">
          <Link to="/composer" onClick={() => setOpenMobile(false)}>
            <PenSquare className="h-3.5 w-3.5" />
            <span>Create Post</span>
          </Link>
        </Button>
      </SidebarFooter>

      <SidebarRail />
    </ShadcnSidebar>
  );
}
