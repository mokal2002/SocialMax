import type { HealthResponse } from "@socialmax/shared";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Database,
  Layers,
  PenSquare,
  RefreshCw,
  Send,
  Server,
  Share2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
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
  const [showDemo, setShowDemo] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Overview
            </h1>
            {activeWorkspace ? (
              <StatusBadge tone="neutral">{activeWorkspace.name}</StatusBadge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Workspace command center, publishing readiness, and live infrastructure health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh Health
          </button>
          <Link
            to="/composer"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <PenSquare className="h-4 w-4" aria-hidden="true" />
            Create Post
          </Link>
        </div>
      </div>

      <DemoBanner
        description="Live social platform OAuth and publishing unlock in Phases 7–9. Toggle between clearly labelled demo preview cards and the live empty state."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      {isError ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">Unable to reach SocialMax API (/api/v1/health)</div>
              <p className="mt-0.5 text-xs opacity-90">
                {errorMessage ?? "Ensure the Express server is running on port 5000."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 sm:self-center"
          >
            Retry Connection
          </button>
        </div>
      ) : null}

      <section
        aria-label="Workspace summary metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Connected Accounts
            </span>
            <Share2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-2xl font-semibold">{showDemo ? "3" : "0"}</span>
            <StatusBadge tone={showDemo ? "indigo" : "neutral"}>
              {showDemo ? "DEMO" : "Live"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {showDemo
              ? "Sample Instagram, LinkedIn, and YouTube profiles."
              : "No social accounts connected yet."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Scheduled Posts
            </span>
            <CalendarClock
              className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-2xl font-semibold">{showDemo ? "2" : "0"}</span>
            <StatusBadge tone={showDemo ? "indigo" : "neutral"}>
              {showDemo ? "DEMO" : "Live"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Queue durability requires Redis + BullMQ in production.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Published Posts
            </span>
            <Send className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-2xl font-semibold">0</span>
            <StatusBadge tone="neutral">Verified Only</StatusBadge>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Demo mode never reports a false Published status.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Failed Posts
            </span>
            <XCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-2xl font-semibold">0</span>
            <StatusBadge tone="success">Healthy</StatusBadge>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            No failed publishing jobs in this workspace.
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Upcoming Posts
            </h2>
            {showDemo ? <StatusBadge tone="indigo">DEMO PREVIEW</StatusBadge> : null}
          </div>

          {showDemo ? (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {DEMO_UPCOMING_POSTS.map((post) => (
                <li
                  key={post.id}
                  className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {post.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {post.platforms.join(", ")} • {post.scheduledFor}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="neutral">{post.status}</StatusBadge>
                    <Link
                      to="/composer"
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={CalendarClock}
                title="No scheduled posts yet"
                description="Draft your first multi-platform post or generate ideas in AI Studio."
                action={
                  <>
                    <Link
                      to="/composer"
                      className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                    >
                      Create Post
                    </Link>
                    <Link
                      to="/accounts"
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Connect Account
                    </Link>
                  </>
                }
              />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-6 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/30">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-600/10 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI Content Suggestions
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
              Draft with Brand Voice Guardrails
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Generate editable captions, hashtags, and campaign plans tailored to{" "}
              <strong>{activeWorkspace?.name ?? "your workspace"}</strong>.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/ai-studio"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Open AI Studio
              </Link>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Edit Brand Voice
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Infrastructure
            </h2>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Server className="h-3.5 w-3.5" aria-hidden="true" /> API Server
                </span>
                <StatusBadge tone={health?.status === "ok" ? "success" : "warning"}>
                  {isLoading ? "..." : (health?.status.toUpperCase() ?? "UNAVAILABLE")}
                </StatusBadge>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Database className="h-3.5 w-3.5" aria-hidden="true" /> MongoDB
                </span>
                <StatusBadge
                  tone={health?.dependencies.mongodb.status === "connected" ? "success" : "warning"}
                >
                  {health?.dependencies.mongodb.status ?? "checking"}
                </StatusBadge>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Queue
                </span>
                <StatusBadge tone={health?.dependencies.queue.durable ? "success" : "warning"}>
                  {health?.dependencies.queue.durable ? "BullMQ + Redis" : "Dev Fallback"}
                </StatusBadge>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Workspace Onboarding Checklist
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Workspace & RBAC active", done: true, to: "/settings" },
            { label: "Connect Google Drive archive", done: false, to: "/media" },
            { label: "Configure AI Studio provider", done: false, to: "/ai-studio" },
            { label: "Connect social platform OAuth", done: false, to: "/accounts" },
          ].map((step) => (
            <Link
              key={step.label}
              to={step.to}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
            >
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  step.done
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-300 dark:text-slate-600"
                }`}
                aria-hidden="true"
              />
              <span className="font-medium text-slate-700 dark:text-slate-200">{step.label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
