import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download, PenSquare } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "../../components/ui/chart";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { fetchWorkspaceAnalytics } from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { DEMO_ANALYTICS_SERIES } from "../demo/demoData";

const analyticsChartConfig = {
  impressions: {
    label: "Impressions",
    color: "var(--chart-1)",
  },
  engagements: {
    label: "Engagements",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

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
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Engage & Automate"
        title="Analytics"
        description="Performance snapshots with source attribution and CSV export."
        badge={
          <Badge variant={hasLiveSnapshots ? "success" : showDemo ? "accent" : "secondary"}>
            {hasLiveSnapshots
              ? `Live (${snapshots[0]?.source})`
              : showDemo
                ? "Demo Snapshot"
                : "No Live Data"}
          </Badge>
        }
        actions={
          <>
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
          </>
        }
      />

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
            <ChartContainer config={analyticsChartConfig} className="h-72 w-full">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="fillImpressions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-impressions)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-impressions)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillEngagements" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-engagements)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-engagements)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} />
                <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="impressions"
                  stroke="var(--color-impressions)"
                  fill="url(#fillImpressions)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="engagements"
                  stroke="var(--color-engagements)"
                  fill="url(#fillEngagements)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No live analytics snapshots yet"
          description="Connect social accounts with analytics permissions and publish posts to collect verified metrics."
        />
      )}
    </PageTransition>
  );
}
