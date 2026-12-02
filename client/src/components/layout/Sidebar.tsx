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
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";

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
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-sm">
          SM
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight text-white">SocialMax</div>
          <div className="text-[11px] text-slate-400">Social Command Center</div>
        </div>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = NAV_ICON_MAP[item.id];
          const isAi = item.id === "ai-studio";
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === "/"}
              onClick={onNavigate}
              className={({ isActive }) =>
                [
                  "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  "focus-visible:outline-2 focus-visible:outline-indigo-400",
                  isActive
                    ? "bg-indigo-600/20 text-white ring-1 ring-inset ring-indigo-500/40"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white",
                ].join(" ")
              }
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isAi ? "text-violet-400" : "text-slate-400 group-hover:text-slate-200"
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </span>
              {isAi ? (
                <span className="rounded-md bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-300">
                  AI
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <span>Phase 1 Foundation</span>
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-300">
              v0.1.0
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Core shell, REST API, and worker health checks active. Auth & workspaces arrive in Phase
            2.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const drawerDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = drawerDialogRef.current;
    if (!dialog) return;

    if (mobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 bg-slate-950 lg:block">
        <div className="sticky top-0 h-dvh">
          <SidebarContent />
        </div>
      </aside>

      <dialog
        ref={drawerDialogRef}
        id="mobile-nav-drawer"
        aria-label="Mobile navigation drawer"
        onClose={onCloseMobile}
        onClick={(e) => {
          if (e.target === drawerDialogRef.current) {
            onCloseMobile();
          }
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85dvw] border-r border-slate-800 bg-slate-950 p-0 text-slate-100 lg:hidden"
      >
        <div className="relative flex h-full flex-col">
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            autoFocus
            className="absolute top-3.5 right-3 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          {mobileOpen ? <SidebarContent onNavigate={onCloseMobile} /> : null}
        </div>
      </dialog>
    </>
  );
}
