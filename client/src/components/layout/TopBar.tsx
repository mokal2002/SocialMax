import {
  CreateWorkspaceInputSchema,
  NAVIGATION_ITEMS,
  type CreateWorkspaceInput,
  type HealthResponse,
} from "@socialmax/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings as SettingsIcon,
  Sun,
  User,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/useAuth";
import { useTheme } from "../../hooks/useTheme";
import {
  ApiClientError,
  createWorkspaceApi,
  fetchWorkspaceNotifications,
  markNotificationReadApi,
} from "../../lib/api";
import { ModalDialog } from "../ui/ModalDialog";
import { StatusBadge } from "../ui/StatusBadge";

interface TopBarProps {
  onOpenMobileMenu: () => void;
  health?: HealthResponse;
}

export function TopBar({ onOpenMobileMenu, health }: TopBarProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, workspaces, activeWorkspace, setActiveWorkspaceId, refreshSession, logout } =
    useAuth();

  const notificationsQuery = useQuery({
    queryKey: ["workspace-notifications", activeWorkspace?.id],
    queryFn: () => fetchWorkspaceNotifications(activeWorkspace!.id),
    enabled: Boolean(activeWorkspace?.id),
  });
  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.readAt).length;
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const createWorkspaceForm = useForm({
    resolver: zodResolver(CreateWorkspaceInputSchema),
    defaultValues: { name: "", timezone: "UTC", brandVoice: "", brandGuidelines: "" },
  });

  const matchingRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return NAVIGATION_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const firstMatch = matchingRoutes[0];
    if (firstMatch) {
      navigate(firstMatch.path);
      setSearchQuery("");
    }
  };

  const handleCreateWorkspace = async (values: CreateWorkspaceInput) => {
    setCreateError(null);
    try {
      const created = await createWorkspaceApi(values);
      await refreshSession();
      setActiveWorkspaceId(created.id);
      createWorkspaceForm.reset();
      setWorkspaceModalOpen(false);
    } catch (err) {
      setCreateError(err instanceof ApiClientError ? err.message : "Failed to create workspace.");
    }
  };

  const handleLogout = async () => {
    await logout();
    setAccountModalOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            aria-controls="mobile-nav-drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-sm font-medium text-slate-800 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Building2
              className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            <span className="max-w-36 truncate sm:max-w-48">
              {activeWorkspace?.name ?? "Select Workspace"}
            </span>
            {activeWorkspace ? (
              <span className="hidden rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-700 sm:inline dark:text-indigo-300">
                {activeWorkspace.role}
              </span>
            ) : null}
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative hidden max-w-md flex-1 md:block">
          <label htmlFor="global-module-search" className="sr-only">
            Jump to module
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="global-module-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Jump to module (e.g. AI Studio, Calendar, Settings)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:bg-slate-800"
          />
          {matchingRoutes.length > 0 ? (
            <ul
              aria-label="Matching modules"
              className="absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              {matchingRoutes.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setSearchQuery("");
                    }}
                    className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-slate-400">{item.path}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {health?.demoModeEnabled ? (
            <StatusBadge tone="indigo">Demo Mode Active</StatusBadge>
          ) : null}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Setup guide and help"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label="System notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-indigo-600" />
            ) : null}
            <span className="sr-only">View system notifications</span>
          </button>

          <button
            type="button"
            onClick={() => setAccountModalOpen(true)}
            aria-label="User account menu"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
              {user ? user.name.charAt(0).toUpperCase() : <User className="h-3.5 w-3.5" />}
            </span>
            <span className="hidden max-w-28 truncate sm:inline">{user?.name ?? "Account"}</span>
          </button>
        </div>
      </header>

      <ModalDialog
        open={workspaceModalOpen}
        onClose={() => setWorkspaceModalOpen(false)}
        title="Switch or Create Workspace"
        description="Every post, media asset, social account, and analytics snapshot is isolated by workspace."
      >
        <div className="space-y-5">
          <div className="space-y-2">
            {workspaces.map((ws) => {
              const isSelected = ws.id === activeWorkspace?.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkspaceId(ws.id);
                    setWorkspaceModalOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-sm transition ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{ws.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Role: <span className="capitalize">{ws.role}</span> • {ws.timezone}
                    </div>
                  </div>
                  {isSelected ? (
                    <Check
                      className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={createWorkspaceForm.handleSubmit(handleCreateWorkspace)}
            className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Create New Workspace
            </div>
            {createError ? (
              <p className="text-xs text-rose-600 dark:text-rose-400">{createError}</p>
            ) : null}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Brand Studio"
                {...createWorkspaceForm.register("name")}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={createWorkspaceForm.formState.isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create
              </button>
            </div>
            {createWorkspaceForm.formState.errors.name ? (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {createWorkspaceForm.formState.errors.name.message}
              </p>
            ) : null}
          </form>
        </div>
      </ModalDialog>

      <ModalDialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="SocialMax Setup & Architecture"
        description="Current Phase 2 authentication & workspace tenancy status."
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            SocialMax runs as a TypeScript monorepo with a React/Vite frontend, an Express{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              /api/v1
            </code>{" "}
            backend, and a standalone BullMQ worker.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Local Infrastructure
            </div>
            <p className="mt-1">
              Start MongoDB & Redis with <code>docker compose up -d</code>, copy{" "}
              <code>.env.example</code> to <code>.env</code>, and run <code>npm run dev</code>.
            </p>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        title="Notifications & System Notices"
        description="Workspace activity alerts and live API/queue diagnostics."
      >
        <div className="space-y-3 text-sm">
          {(notificationsQuery.data ?? []).map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={async () => {
                if (activeWorkspace && !n.readAt) {
                  await markNotificationReadApi(activeWorkspace.id, n.id);
                  await queryClient.invalidateQueries({
                    queryKey: ["workspace-notifications", activeWorkspace.id],
                  });
                }
                setNotificationsOpen(false);
                if (n.postId) navigate("/composer");
              }}
              className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                n.readAt
                  ? "border-slate-200 opacity-75 dark:border-slate-800"
                  : "border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/60 dark:bg-indigo-950/30"
              }`}
            >
              <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
              <div className="mt-0.5 text-slate-600 dark:text-slate-300">{n.message}</div>
            </button>
          ))}
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-medium">Database Status</span>
              <StatusBadge
                tone={health?.dependencies.mongodb.status === "connected" ? "success" : "warning"}
              >
                {health?.dependencies.mongodb.status ?? "checking"}
              </StatusBadge>
            </div>
            {health?.dependencies.mongodb.message ? (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {health.dependencies.mongodb.message}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-medium">Background Queue</span>
              <StatusBadge tone={health?.dependencies.queue.durable ? "success" : "warning"}>
                {health?.dependencies.queue.mode ?? "checking"}
              </StatusBadge>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {health?.dependencies.queue.message ?? "Checking Redis/BullMQ queue status..."}
            </p>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        title="Account & Session"
        description="Signed in with HTTP-only session cookie and CSRF protection."
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="font-semibold text-slate-900 dark:text-white">{user?.name}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</div>
            {activeWorkspace ? (
              <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                Active workspace: <strong>{activeWorkspace.name}</strong> ({activeWorkspace.role})
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setAccountModalOpen(false);
                navigate("/settings");
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <SettingsIcon className="h-4 w-4" aria-hidden="true" />
              Workspace Settings
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
