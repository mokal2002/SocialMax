import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download, PenSquare } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { useTheme } from "../../hooks/useTheme";
import { fetchWorkspaceAnalytics } from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { DEMO_ANALYTICS_SERIES } from "../demo/demoData";

export function AnalyticsPage() {
  const { activeWorkspace } = useAuth();
  const { resolvedTheme } = useTheme();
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

  const gridStroke = resolvedTheme === "dark" ? "#262d3d" : "#e2e8f0";
  const axisStroke = resolvedTheme === "dark" ? "#94a3b8" : "#64748b";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
            <Badge variant={hasLiveSnapshots ? "success" : showDemo ? "accent" : "secondary"}>
              {hasLiveSnapshots
                ? `Live (${snapshots[0]?.source})`
                : showDemo
                  ? "Demo Snapshot"
                  : "No Live Data"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Performance snapshots with source attribution and CSV export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={providerFilter} onValueChange={setProviderFilter}>
            <SelectTrigger aria-label="Filter analytics by platform" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              <SelectItem value="instagram">Instagram</SelectItem>
              <SelectItem value="facebook_page">Facebook Pages</SelectItem>
              <SelectItem value="linkedin">LinkedIn</SelectItem>
              <SelectItem value="youtube">YouTube</SelectItem>
            </SelectContent>
          </Select>

          {workspaceId && hasLiveSnapshots ? (
            <Button asChild variant="outline" size="sm">
              <a href={`/api/v1/workspaces/${workspaceId}/analytics/export.csv`}>
                <Download />
                <span>Export CSV</span>
              </a>
            </Button>
          ) : null}
          <Button asChild size="sm">
            <Link to="/composer">
              <PenSquare />
              <span>Create Post</span>
            </Link>
          </Button>
        </div>
      </div>

      {!hasLiveSnapshots ? (
        <DemoBanner
          description="SocialMax never fabricates live metrics. Toggle Demo Preview to inspect the chart layout."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {chartData.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Impressions & Engagements</CardTitle>
              <CardDescription className="mt-1">
                {hasLiveSnapshots
                  ? `Source: ${snapshots[0]?.source} · Last updated: ${new Date(snapshots[snapshots.length - 1]!.fetchedAt).toLocaleString()}`
                  : "Source: Demo Sample Dataset"}
              </CardDescription>
            </div>
            <Badge variant={hasLiveSnapshots ? "success" : "accent"}>
              {hasLiveSnapshots ? "Live" : "Demo"}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="date" stroke={axisStroke} fontSize={12} />
                  <YAxis stroke={axisStroke} fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: resolvedTheme === "dark" ? "#111827" : "#ffffff",
                      borderColor: gridStroke,
                      borderRadius: "0.5rem",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="impressions"
                    stroke="#7c3aed"
                    fill="#8b5cf6"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="engagements"
                    stroke="#4f46e5"
                    fill="#6366f1"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No live analytics snapshots yet"
          description="Connect social accounts with analytics permissions and publish posts to collect verified metrics."
        />
      )}
    </div>
  );
}
