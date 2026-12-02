import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download } from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { fetchWorkspaceAnalytics } from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { DEMO_ANALYTICS_SERIES } from "../demo/demoData";

export function AnalyticsPage() {
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const [providerFilter, setProviderFilter] = useState("all");
  const [showDemo, setShowDemo] = useState(false);

  const analyticsQuery = useQuery({
    queryKey: ["workspace-analytics", workspaceId, providerFilter],
    queryFn: () => fetchWorkspaceAnalytics(workspaceId!, providerFilter),
    enabled: Boolean(workspaceId),
  });

  const snapshots = analyticsQuery.data?.snapshots ?? [];
  const hasLiveSnapshots = snapshots.length > 0;

  const chartData = hasLiveSnapshots
    ? snapshots.map((s) => ({
        date: s.metricDate,
        impressions: s.metrics.impressions,
        engagements: s.metrics.engagements,
      }))
    : showDemo
      ? DEMO_ANALYTICS_SERIES
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Analytics
            </h1>
            <StatusBadge tone={hasLiveSnapshots ? "success" : showDemo ? "indigo" : "neutral"}>
              {hasLiveSnapshots
                ? `Live (${snapshots[0]?.source})`
                : showDemo
                  ? "DEMO SNAPSHOT"
                  : "No Live Data"}
            </StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Performance snapshots with source attribution, freshness timestamps, and CSV export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter analytics by platform"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="all">All platforms</option>
            <option value="instagram">Instagram</option>
            <option value="facebook_page">Facebook Pages</option>
            <option value="linkedin">LinkedIn</option>
            <option value="youtube">YouTube</option>
          </select>

          {workspaceId && hasLiveSnapshots ? (
            <a
              href={`/api/v1/workspaces/${workspaceId}/analytics/export.csv`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </a>
          ) : null}
        </div>
      </div>

      {!hasLiveSnapshots ? (
        <DemoBanner
          title="No Live Analytics Snapshots Recorded Yet"
          description="SocialMax never fabricates live metrics. Toggle Demo Preview to inspect the chart layout."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {chartData.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Impressions & Engagements
              </h2>
              <p className="text-xs text-slate-500">
                {hasLiveSnapshots
                  ? `Source: ${snapshots[0]?.source} • Last updated: ${new Date(snapshots[snapshots.length - 1]!.fetchedAt).toLocaleString()}`
                  : "Source: Demo Sample Dataset"}
              </p>
            </div>
            <StatusBadge tone={hasLiveSnapshots ? "success" : "indigo"}>
              {hasLiveSnapshots ? "LIVE" : "DEMO"}
            </StatusBadge>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="impressions"
                  stroke="#4f46e5"
                  fill="#6366f1"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="engagements"
                  stroke="#7c3aed"
                  fill="#8b5cf6"
                  fillOpacity={0.22}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No live analytics snapshots yet"
          description="Connect social accounts with analytics permissions and publish posts to collect verified metrics."
        />
      )}
    </div>
  );
}
