import type { HealthResponse } from "@socialmax/shared";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  Database,
  Layers,
  PenSquare,
  RefreshCw,
  Send,
  Server,
  Share2,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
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
import { PageTransition, StaggerGrid, StaggerItem } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import { Progress } from "../../components/ui/progress";
import { useProductTour } from "../../hooks/useProductTour";
import {
  fetchAiStatus,
  fetchDriveStatus,
  fetchWorkspacePosts,
  fetchWorkspaceSocialAccounts,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { DEMO_UPCOMING_POSTS } from "../demo/demoData";

interface OverviewPageProps {
  health?: HealthResponse;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
}

export function OverviewPage({
  health,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: OverviewPageProps) {
  const { activeWorkspace } = useAuth();
  const {
    completed: tourCompleted,
    checklistDismissed,
    startTour,
    dismissChecklist,
  } = useProductTour();
  const workspaceId = activeWorkspace?.id;
  const [showDemo, setShowDemo] = useState(false);

  const postsQuery = useQuery({
    queryKey: ["workspace-posts", workspaceId],
    queryFn: () => fetchWorkspacePosts(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const accountsQuery = useQuery({
    queryKey: ["social-accounts", workspaceId],
    queryFn: () => fetchWorkspaceSocialAccounts(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const aiStatusQuery = useQuery({
    queryKey: ["ai-status", workspaceId],
    queryFn: () => fetchAiStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const driveQuery = useQuery({
    queryKey: ["drive-status", workspaceId],
    queryFn: () => fetchDriveStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const liveAccountsCount = accountsQuery.data?.accounts.length ?? 0;
  const allPosts = postsQuery.data ?? [];
  const scheduledPosts = allPosts.filter((p) => p.status === "scheduled");
  const publishedPosts = allPosts.filter((p) => p.status === "published");
  const aiReady = Boolean(
    aiStatusQuery.data?.geminiConfigured || aiStatusQuery.data?.openaiConfigured,
  );
  const driveConnected = Boolean(driveQuery.data?.connected);

  const onboardingSteps: Array<{
    label: string;
    done: boolean;
    to?: string;
    onClick?: () => void;
  }> = [
    { label: "Take the guided product tour", done: tourCompleted, onClick: startTour },
    { label: "Workspace & roles configured", done: true, to: "/settings" },
    { label: "Configure AI provider keys", done: aiReady, to: "/settings" },
    { label: "Connect Google Drive storage", done: driveConnected, to: "/media" },
    { label: "Connect a social account", done: liveAccountsCount > 0, to: "/accounts" },
    { label: "Create your first post", done: allPosts.length > 0, to: "/composer" },
  ];
  const completedCount = onboardingSteps.filter((s) => s.done).length;
  const onboardingProgress = Math.round((completedCount / onboardingSteps.length) * 100);
  const allOnboardingDone = completedCount === onboardingSteps.length;
  const infraNeedsAttention =
    isError ||
    health?.status !== "ok" ||
    health?.dependencies.mongodb.status !== "connected" ||
    !health?.dependencies.queue.durable;

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Overview"
        description="Manage upcoming posts, connected channels, and AI content workflows."
        badge={activeWorkspace ? <Badge variant="secondary">{activeWorkspace.name}</Badge> : null}
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={startTour}>
              <Compass />
              <span>Take Tour</span>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className={isLoading ? "motion-safe:animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
            <Button asChild size="sm">
              <Link to="/composer">
                <PenSquare />
                <span>Create Post</span>
              </Link>
            </Button>
          </>
        }
      />

      {health?.demoModeEnabled ? (
        <DemoBanner
          description="Toggle sample preview cards to explore layouts, or view your live workspace data."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {isError ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">Unable to reach SocialMax API</div>
              <p className="mt-0.5 text-xs opacity-90">
                {errorMessage ?? "Ensure the backend server is running."}
              </p>
            </div>
          </div>
          <Button type="button" variant="destructive" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Key Metrics */}
      <StaggerGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <Card className="h-full transition-colors hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Connected Accounts
              </CardTitle>
              <Share2 className="h-4 w-4 text-primary" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-semibold">{showDemo ? 3 : liveAccountsCount}</span>
                {showDemo ? <Badge variant="accent">Demo</Badge> : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {showDemo
                  ? "Sample Instagram, LinkedIn, and YouTube profiles."
                  : liveAccountsCount > 0
                    ? "Active OAuth channels in this workspace."
                    : "No social accounts connected yet."}
              </p>
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full transition-colors hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Scheduled Posts
              </CardTitle>
              <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">
                {showDemo ? DEMO_UPCOMING_POSTS.length : scheduledPosts.length}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {showDemo
                  ? `${DEMO_UPCOMING_POSTS.length} sample posts in queue.`
                  : scheduledPosts.length > 0
                    ? `${scheduledPosts.length} queued for publishing.`
                    : "No posts scheduled."}
              </p>
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full transition-colors hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Published Posts
              </CardTitle>
              <Send className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{publishedPosts.length}</div>
              <p className="mt-1 text-xs text-muted-foreground">
                {allPosts.length} total posts in workspace.
              </p>
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full transition-colors hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                AI Studio
              </CardTitle>
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-semibold">{aiReady ? "Ready" : "Setup"}</span>
                <Badge variant={aiReady ? "success" : "secondary"}>
                  {aiReady ? "Configured" : "Needs Key"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {aiReady
                  ? "AI captions, hashtags, and image generation enabled."
                  : "Add your Gemini or OpenAI key in Settings."}
              </p>
            </CardContent>
          </Card>
        </StaggerItem>
      </StaggerGrid>

      {/* Main Content Grid */}
      <section className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming Posts</CardTitle>
              <CardDescription className="mt-1">
                Scheduled queue and upcoming content.
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/calendar">View Calendar</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {showDemo ? (
              <div className="space-y-3">
                {DEMO_UPCOMING_POSTS.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">{post.title}</span>
                        <Badge variant="accent">Demo</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {post.platforms.join(" · ")} · {post.scheduledFor}
                      </p>
                    </div>
                    <Badge variant="secondary" className="self-start sm:self-center">
                      {post.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : scheduledPosts.length > 0 ? (
              <div className="space-y-3">
                {scheduledPosts.slice(0, 5).map((post) => (
                  <Link
                    key={post.id}
                    to="/composer"
                    state={{ loadPostId: post.id }}
                    className="flex flex-col justify-between gap-2 rounded-lg border p-3.5 transition hover:bg-accent/50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{post.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {post.scheduledAt
                          ? new Date(post.scheduledAt).toLocaleString()
                          : "Scheduled"}
                      </p>
                    </div>
                    <Badge variant="accent" className="self-start sm:self-center">
                      {post.status}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="No scheduled posts yet"
                description="Draft your first multi-platform post or generate ideas in AI Studio."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild size="sm">
                      <Link to="/composer">Create Post</Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/accounts">Connect Account</Link>
                    </Button>
                  </div>
                }
              />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card className="border-primary/25 bg-accent/30">
            <CardHeader>
              <div className="mb-1">
                <Badge variant="accent">
                  <Sparkles className="h-3 w-3" />
                  AI Suggestions
                </Badge>
              </div>
              <CardTitle>Draft with Brand Voice</CardTitle>
              <CardDescription>
                Generate editable captions, hashtags, and visuals tailored to{" "}
                <strong className="text-foreground">{activeWorkspace?.name ?? "your brand"}</strong>
                .
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to="/ai-studio">Open AI Studio</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/settings">Brand Voice</Link>
              </Button>
            </CardContent>
          </Card>

          {infraNeedsAttention ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Infrastructure Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Server className="h-3.5 w-3.5" aria-hidden="true" /> API
                  </span>
                  <Badge variant={health?.status === "ok" ? "success" : "warning"}>
                    {isLoading ? "..." : (health?.status ?? "unavailable")}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Database className="h-3.5 w-3.5" aria-hidden="true" /> MongoDB
                  </span>
                  <Badge
                    variant={
                      health?.dependencies.mongodb.status === "connected" ? "success" : "warning"
                    }
                  >
                    {health?.dependencies.mongodb.status ?? "checking"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Queue
                  </span>
                  <Badge variant={health?.dependencies.queue.durable ? "success" : "warning"}>
                    {health?.dependencies.queue.durable ? "Redis BullMQ" : "Dev Fallback"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ) : null}
          {!allOnboardingDone && !checklistDismissed ? (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Getting Started</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="accent">
                      {completedCount} / {onboardingSteps.length}
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => dismissChecklist(true)}
                      className="h-6 px-2 text-xs text-muted-foreground"
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  Complete these steps to finish setting up your workspace.
                </CardDescription>
                <Progress value={onboardingProgress} className="mt-2 h-1.5" />
              </CardHeader>
              <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {onboardingSteps.map((step) =>
                  step.onClick ? (
                    <button
                      key={step.label}
                      type="button"
                      onClick={step.onClick}
                      className="flex w-full items-center justify-between gap-2.5 rounded-lg border p-3 text-left text-sm transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={
                            step.done
                              ? "h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                              : "h-4 w-4 shrink-0 text-muted-foreground/40"
                          }
                          aria-hidden="true"
                        />
                        <span className="font-medium">{step.label}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  ) : (
                    <Link
                      key={step.label}
                      to={step.to ?? "/"}
                      className="flex items-center justify-between gap-2.5 rounded-lg border p-3 text-sm transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={
                            step.done
                              ? "h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                              : "h-4 w-4 shrink-0 text-muted-foreground/40"
                          }
                          aria-hidden="true"
                        />
                        <span className="font-medium">{step.label}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  ),
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </section>
    </PageTransition>
  );
}
