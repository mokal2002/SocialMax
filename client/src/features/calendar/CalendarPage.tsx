import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, PenSquare } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Calendar } from "../../components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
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
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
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
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [providerFilter, setProviderFilter] = useState<string>("all");
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);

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
    toast.success(`Rescheduled post to ${isoDate} (10:00 UTC).`);
    await queryClient.invalidateQueries({ queryKey: ["calendar-posts", workspaceId] });
  };

  const posts = calendarQuery.data ?? [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Create & Plan"
        title="Content Calendar"
        description="Drag posts between days in Week or Month view to reschedule."
        badge={<Badge variant="secondary">Timezone: {timezone}</Badge>}
        actions={
          <Button asChild size="sm">
            <Link to="/composer">
              <PenSquare />
              <span>New Post</span>
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as "month" | "week" | "list")}>
          <TabsList>
            <TabsTrigger value="month">Month</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="list">List</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter by post status" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="awaiting_approval">Awaiting approval</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>

          <Select value={providerFilter} onValueChange={setProviderFilter}>
            <SelectTrigger aria-label="Filter by platform" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              <SelectItem value="instagram">Instagram</SelectItem>
              <SelectItem value="facebook_page">Facebook Pages</SelectItem>
              <SelectItem value="linkedin">LinkedIn</SelectItem>
              <SelectItem value="youtube">YouTube</SelectItem>
              <SelectItem value="x">X</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 xl:col-span-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Jump to Date</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center p-3 pt-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md"
            />
          </CardContent>
        </Card>

        <div className="min-w-0 lg:col-span-8 xl:col-span-9">
          {posts.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" />}
              title="No posts match your calendar filters"
              description="Create or schedule posts in the Composer to view them on your workspace calendar."
              action={
                <Button asChild size="sm">
                  <Link to="/composer">Create First Post</Link>
                </Button>
              }
            />
          ) : view === "list" ? (
            <div className="space-y-3">
              {posts.map((post) => (
                <Card key={post.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{post.title}</span>
                        <Badge variant={post.status === "approved" ? "success" : "accent"}>
                          {post.status}
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {post.variants.map((v) => v.provider).join(" · ")} ·{" "}
                        {post.scheduledAt
                          ? formatInTimezone(post.scheduledAt, timezone)
                          : "Unscheduled"}
                      </div>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/composer" state={{ loadPostId: post.id }}>
                        Open in Composer
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {upcomingDays.map((day) => {
                const dayPosts = posts.filter((p) => p.scheduledAt?.slice(0, 10) === day.isoDate);
                return (
                  <Card
                    key={day.key}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => void handleDropOnDay(day.isoDate)}
                    className="min-h-36 p-3"
                  >
                    <div className="text-xs font-semibold text-muted-foreground">{day.label}</div>
                    <div className="mt-2 space-y-1.5">
                      {dayPosts.map((p) => (
                        <div
                          key={p.id}
                          draggable
                          onDragStart={() => setDraggedPostId(p.id)}
                          className="cursor-grab rounded-lg border border-primary/25 bg-accent/60 p-2 text-xs"
                        >
                          <div className="truncate font-medium">{p.title}</div>
                          <div className="mt-0.5 text-[10px] text-muted-foreground">{p.status}</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
