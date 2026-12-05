import { zodResolver } from "@hookform/resolvers/zod";
import {
  CreateWorkspaceInputSchema,
  NAVIGATION_ITEMS,
  type CreateWorkspaceInput,
  type HealthResponse,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  HelpCircle,
  Layers,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "../../features/auth/useAuth";
import { useProductTour } from "../../hooks/useProductTour";
import { useTheme } from "../../hooks/useTheme";
import {
  ApiClientError,
  createWorkspaceApi,
  fetchWorkspaceNotifications,
  markNotificationReadApi,
} from "../../lib/api";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface TopBarProps {
  health?: HealthResponse;
}

export function TopBar({ health }: TopBarProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const { user, workspaces, activeWorkspace, setActiveWorkspaceId, refreshSession, logout } =
    useAuth();
  const { startTour } = useProductTour();
  const { theme, resolvedTheme, setTheme } = useTheme();

  const notificationsQuery = useQuery({
    queryKey: ["workspace-notifications", activeWorkspace?.id],
    queryFn: () => fetchWorkspaceNotifications(activeWorkspace!.id),
    enabled: Boolean(activeWorkspace?.id),
  });
  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.readAt).length;

  const [commandOpen, setCommandOpen] = useState(false);
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const createWorkspaceForm = useForm({
    resolver: zodResolver(CreateWorkspaceInputSchema),
    defaultValues: { name: "", timezone: "UTC", brandVoice: "", brandGuidelines: "" },
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeNavItem =
    NAVIGATION_ITEMS.find((item) =>
      item.path === "/" ? pathname === "/" : pathname.startsWith(item.path),
    ) ?? NAVIGATION_ITEMS[0];

  const handleCreateWorkspace = async (values: CreateWorkspaceInput) => {
    setCreateError(null);
    try {
      const created = await createWorkspaceApi(values);
      await refreshSession();
      setActiveWorkspaceId(created.id);
      createWorkspaceForm.reset();
      setCreateWorkspaceOpen(false);
      toast.success(`Workspace "${created.name}" created.`);
    } catch (err) {
      setCreateError(err instanceof ApiClientError ? err.message : "Failed to create workspace.");
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out.");
  };

  const initials = (user?.name ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background/80 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <SidebarTrigger className="-ml-1" aria-label="Toggle navigation menu" />
          <Separator orientation="vertical" className="hidden h-4 sm:block" />

          {/* Workspace Switcher Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                data-tour="workspace-switcher"
                className="h-9 max-w-[180px] gap-2 px-2.5 sm:max-w-[220px]"
              >
                <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate text-sm font-medium">
                  {activeWorkspace?.name ?? "Select workspace"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {workspaces.map((ws) => (
                <DropdownMenuItem
                  key={ws.id}
                  onClick={() => setActiveWorkspaceId(ws.id)}
                  className="flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{ws.name}</div>
                    <div className="text-xs capitalize text-muted-foreground">{ws.role}</div>
                  </div>
                  {ws.id === activeWorkspace?.id ? (
                    <Check className="h-4 w-4 shrink-0 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setCreateWorkspaceOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>Create Workspace</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Breadcrumb className="hidden xl:flex">
            <BreadcrumbList>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium">{activeNavItem.label}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Official shadcn Command Quick Jump */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-tour="command-palette"
            onClick={() => setCommandOpen(true)}
            className="hidden h-8 w-44 justify-between px-2.5 text-xs text-muted-foreground md:inline-flex xl:w-56"
          >
            <span className="flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jump to page...</span>
            </span>
            <kbd className="pointer-events-none rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </kbd>
          </Button>
          {/* System Status Pill (opens Diagnostics dialog) */}
          <button
            type="button"
            onClick={() => setDiagnosticsOpen(true)}
            title="System status"
            className="hidden cursor-pointer sm:inline-flex"
          >
            <Badge variant={health?.status === "ok" ? "success" : "warning"}>
              {health?.status === "ok" ? "OK" : "Degraded"}
            </Badge>
          </button>

          {/* Notifications */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Notifications"
            onClick={() => setNotificationsOpen(true)}
            className="relative"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
            ) : null}
          </Button>

          {/* Guided Product Tour */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Guided product tour"
            title="Take guided product tour"
            onClick={startTour}
          >
            <HelpCircle className="h-4 w-4" />
          </Button>

          {/* Theme Switcher (Light / Dark / Glass / System) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                data-tour="theme-switcher"
                aria-label="Theme preference"
              >
                {theme === "ios" ? (
                  <Layers className="h-4 w-4 text-sky-400" />
                ) : theme === "glass" ? (
                  <Sparkles className="h-4 w-4 text-primary" />
                ) : resolvedTheme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Theme</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setTheme("light")}>
                <Sun className="h-4 w-4" />
                <span>Light</span>
                {theme === "light" ? <Check className="ml-auto h-3.5 w-3.5" /> : null}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                <Moon className="h-4 w-4" />
                <span>Dark</span>
                {theme === "dark" ? <Check className="ml-auto h-3.5 w-3.5" /> : null}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("glass")}>
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Glass</span>
                <span className="ml-1.5 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  Exp
                </span>
                {theme === "glass" ? <Check className="ml-auto h-3.5 w-3.5" /> : null}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("ios")}>
                <Layers className="h-4 w-4 text-sky-400" />
                <span>iOS Backdrop</span>
                <span className="ml-1.5 rounded bg-sky-400/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                  New
                </span>
                {theme === "ios" ? <Check className="ml-auto h-3.5 w-3.5" /> : null}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                <Monitor className="h-4 w-4" />
                <span>System</span>
                {theme === "system" ? <Check className="ml-auto h-3.5 w-3.5" /> : null}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Account Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 px-1.5 sm:px-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[120px] truncate text-sm font-medium sm:inline">
                  {user?.name ?? "Account"}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-medium text-foreground">{user?.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/settings")}>
                <SettingsIcon className="h-4 w-4" />
                <span>Workspace Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDiagnosticsOpen(true)}>
                <Building2 className="h-4 w-4" />
                <span>System Diagnostics</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => void handleLogout()}
                className="text-destructive focus:text-destructive"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Official shadcn Command Quick Jump */}
      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Search routes or modules..." />
        <CommandList>
          <CommandEmpty>No matching page found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {NAVIGATION_ITEMS.map((route) => (
              <CommandItem
                key={route.id}
                value={`${route.label} ${route.path}`}
                onSelect={() => {
                  navigate(route.path);
                  setCommandOpen(false);
                }}
              >
                <span>{route.label}</span>
                <span className="ml-auto text-xs text-muted-foreground">{route.path}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      {/* Create Workspace Dialog */}
      <Dialog open={createWorkspaceOpen} onOpenChange={setCreateWorkspaceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Workspace</DialogTitle>
            <DialogDescription>
              Organize separate brands, social accounts, and team permissions.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={createWorkspaceForm.handleSubmit(handleCreateWorkspace)}
            className="space-y-4"
          >
            {createError ? (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {createError}
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="new-ws-name">Workspace Name</Label>
              <Input
                id="new-ws-name"
                placeholder="e.g. Brand Studio"
                {...createWorkspaceForm.register("name")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-ws-tz">Timezone (IANA)</Label>
              <Input
                id="new-ws-tz"
                placeholder="UTC or America/New_York"
                {...createWorkspaceForm.register("timezone")}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateWorkspaceOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createWorkspaceForm.formState.isSubmitting}>
                {createWorkspaceForm.formState.isSubmitting ? "Creating..." : "Create Workspace"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Notifications Dialog */}
      <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
            <DialogDescription>
              Approval requests, publishing updates, and automation alerts.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {(notificationsQuery.data ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                You are all caught up.
              </p>
            ) : (
              (notificationsQuery.data ?? []).map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-3 rounded-lg border p-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{n.title}</div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
                  </div>
                  {!n.readAt && activeWorkspace ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await markNotificationReadApi(activeWorkspace.id, n.id);
                        await queryClient.invalidateQueries({
                          queryKey: ["workspace-notifications", activeWorkspace.id],
                        });
                      }}
                    >
                      Mark read
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* System Diagnostics Dialog (developer-accessible without cluttering UI) */}
      <Dialog open={diagnosticsOpen} onOpenChange={setDiagnosticsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>System Diagnostics</DialogTitle>
            <DialogDescription>
              Live API, database, and background queue connectivity.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-muted-foreground">API Service</span>
              <Badge variant={health?.status === "ok" ? "success" : "warning"}>
                {health?.status ?? "unknown"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-muted-foreground">MongoDB</span>
              <Badge
                variant={
                  health?.dependencies.mongodb.status === "connected" ? "success" : "warning"
                }
              >
                {health?.dependencies.mongodb.status ?? "unknown"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-muted-foreground">
                Queue ({health?.dependencies.queue.mode ?? "unknown"})
              </span>
              <Badge variant={health?.dependencies.queue.durable ? "success" : "warning"}>
                {health?.dependencies.queue.status ?? "unknown"}
              </Badge>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
