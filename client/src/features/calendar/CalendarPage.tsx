import { CalendarDays, PenSquare } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useAuth } from "../auth/useAuth";
import { DEMO_UPCOMING_POSTS } from "../demo/demoData";

export function CalendarPage() {
  const { activeWorkspace } = useAuth();
  const [view, setView] = useState<"month" | "week" | "list">("list");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showDemo, setShowDemo] = useState(true);

  const filteredPosts = DEMO_UPCOMING_POSTS.filter(
    (p) => statusFilter === "all" || p.status === statusFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Content Calendar
            </h1>
            <StatusBadge tone="neutral">Timezone: {activeWorkspace?.timezone ?? "UTC"}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Plan, filter, and reschedule workspace posts across month, week, and list views.
          </p>
        </div>

        <Link
          to="/composer"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <PenSquare className="h-4 w-4" aria-hidden="true" />
          Schedule Post
        </Link>
      </div>

      <DemoBanner
        title="Calendar Preview (Phase 10 Drag/Drop & Live Posts)"
        description="Posts are stored in UTC and displayed in your workspace timezone. Live calendar sync arrives in Phase 10."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(["month", "week", "list"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                view === mode
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by post status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="all">All statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="awaiting_approval">Awaiting approval</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {showDemo ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {view} view
            </span>
            <StatusBadge tone="indigo">DEMO ITEMS</StatusBadge>
          </div>
          <div className="space-y-3">
            {filteredPosts.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {item.platforms.join(" • ")} — {item.scheduledFor}
                  </div>
                </div>
                <StatusBadge tone="neutral">{item.status}</StatusBadge>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="Your content calendar is empty"
          description="Create and schedule posts in the Composer to populate your workspace calendar."
          action={
            <Link
              to="/composer"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Create First Post
            </Link>
          }
        />
      )}
    </div>
  );
}
