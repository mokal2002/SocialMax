import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, PenSquare } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { fetchCalendarPosts, rescheduleCalendarPostApi } from "../../lib/api";
import { useAuth } from "../auth/useAuth";

function formatInTimezone(isoString: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoString));
  } catch {
    return new Date(isoString).toUTCString();
  }
}

export function CalendarPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const timezone = activeWorkspace?.timezone || "UTC";

  const [view, setView] = useState<"month" | "week" | "list">("list");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [providerFilter, setProviderFilter] = useState<string>("all");
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const calendarQuery = useQuery({
    queryKey: ["calendar-posts", workspaceId, statusFilter, providerFilter],
    queryFn: () =>
      fetchCalendarPosts(workspaceId!, {
        status: statusFilter,
        provider: providerFilter,
      }),
    enabled: Boolean(workspaceId),
  });

  const upcomingDays = useMemo(() => {
    const days: Array<{ key: string; label: string; isoDate: string }> = [];
    const base = new Date();
    const count = view === "week" ? 7 : 14;
    for (let i = 0; i < count; i++) {
      const d = new Date(base.getTime() + i * 86_400_000);
      const isoDate = d.toISOString().slice(0, 10);
      days.push({
        key: isoDate,
        label: d.toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        isoDate,
      });
    }
    return days;
  }, [view]);

  const handleDropOnDay = async (isoDate: string) => {
    if (!workspaceId || !draggedPostId) return;
    const nextIso = `${isoDate}T10:00:00.000Z`;
    await rescheduleCalendarPostApi(workspaceId, draggedPostId, nextIso);
    setDraggedPostId(null);
    setFeedback(`Rescheduled post to ${isoDate} (10:00 UTC)`);
    await queryClient.invalidateQueries({ queryKey: ["calendar-posts", workspaceId] });
  };

  const posts = calendarQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Content Calendar
            </h1>
            <StatusBadge tone="neutral">Timezone: {timezone}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Stored in UTC, displayed in your workspace timezone. Drag posts between days in
            Week/Month view to reschedule.
          </p>
        </div>

        <Link
          to="/composer"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <PenSquare className="h-4 w-4" aria-hidden="true" />
          New Post
        </Link>
      </div>

      {feedback ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {feedback}
        </div>
      ) : null}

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

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by post status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="awaiting_approval">Awaiting approval</option>
            <option value="approved">Approved</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>

          <select
            aria-label="Filter by platform"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="all">All platforms</option>
            <option value="instagram">Instagram</option>
            <option value="facebook_page">Facebook Pages</option>
            <option value="linkedin">LinkedIn</option>
            <option value="youtube">YouTube</option>
            <option value="x">X</option>
          </select>
        </div>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No posts match your calendar filters"
          description="Create or schedule posts in the Composer to view them on your workspace calendar."
          action={
            <Link
              to="/composer"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Create First Post
            </Link>
          }
        />
      ) : view === "list" ? (
        <div className="space-y-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {post.title}
                  </span>
                  <StatusBadge tone={post.status === "approved" ? "success" : "indigo"}>
                    {post.status}
                  </StatusBadge>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {post.variants.map((v) => v.provider).join(" • ")} •{" "}
                  {post.scheduledAt ? formatInTimezone(post.scheduledAt, timezone) : "Unscheduled"}
                </div>
              </div>
              <Link
                to="/composer"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Open in Composer
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {upcomingDays.map((day) => {
            const dayPosts = posts.filter((p) => p.scheduledAt?.slice(0, 10) === day.isoDate);
            return (
              <div
                key={day.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleDropOnDay(day.isoDate)}
                className="min-h-36 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {day.label}
                </div>
                <div className="mt-2 space-y-1.5">
                  {dayPosts.map((p) => (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={() => setDraggedPostId(p.id)}
                      className="cursor-grab rounded-xl border border-indigo-200 bg-indigo-50/70 p-2 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/40"
                    >
                      <div className="truncate font-medium text-slate-900 dark:text-white">
                        {p.title}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-500">{p.status}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
