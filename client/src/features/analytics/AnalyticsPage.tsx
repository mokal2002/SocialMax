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
import { DEMO_ANALYTICS_SERIES } from "../demo/demoData";

export function AnalyticsPage() {
  const [showDemo, setShowDemo] = useState(true);

  const exportDemoCsv = () => {
    const header = "date,impressions,engagements\n";
    const rows = DEMO_ANALYTICS_SERIES.map(
      (r) => `${r.date},${r.impressions},${r.engagements}`,
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "socialmax-demo-analytics.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Analytics
            </h1>
            <StatusBadge tone={showDemo ? "indigo" : "neutral"}>
              {showDemo ? "DEMO SNAPSHOT" : "Live: No Data"}
            </StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Account reach, engagement trends, and CSV export grounded in verified provider data.
          </p>
        </div>

        {showDemo ? (
          <button
            type="button"
            onClick={exportDemoCsv}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Demo CSV
          </button>
        ) : null}
      </div>

      <DemoBanner
        title="Live Analytics Snapshots Unlock in Phase 11"
        description="SocialMax never fabricates live metrics. Toggle Demo Preview to inspect the Recharts visualization."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      {showDemo ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                7-Day Impressions & Engagements
              </h2>
              <p className="text-xs text-slate-500">Source: Demo Sample Dataset</p>
            </div>
            <StatusBadge tone="indigo">DEMO</StatusBadge>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO_ANALYTICS_SERIES}>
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
          description="Connect social accounts and publish posts to collect verified performance snapshots."
        />
      )}
    </div>
  );
}
