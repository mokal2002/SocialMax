import type { HealthResponse } from "@socialmax/shared";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Layers,
  PenSquare,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/ui/StatusBadge";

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
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Overview
            </h1>
            <StatusBadge tone="indigo">Phase 1 Foundation</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live backend connectivity, queue durability status, and workspace readiness.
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
        aria-label="Infrastructure health summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              API Server
            </span>
            <Server className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xl font-semibold">
              {isLoading ? "Checking..." : health ? health.status.toUpperCase() : "UNAVAILABLE"}
            </span>
            {health ? (
              <StatusBadge tone={health.status === "ok" ? "success" : "warning"}>
                {health.environment}
              </StatusBadge>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {health
              ? `v${health.version} • Uptime ${health.uptimeSeconds}s`
              : "Waiting for /api/v1/health"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              MongoDB
            </span>
            <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xl font-semibold capitalize">
              {isLoading ? "Checking..." : (health?.dependencies.mongodb.status ?? "Unknown")}
            </span>
            {health ? (
              <StatusBadge
                tone={health.dependencies.mongodb.status === "connected" ? "success" : "warning"}
              >
                readyState {health.dependencies.mongodb.readyState}
              </StatusBadge>
            ) : null}
          </div>
          <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
            {health?.dependencies.mongodb.message ??
              "Primary data store for users, workspaces, posts, and audit logs."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Background Queue
            </span>
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xl font-semibold">
              {isLoading
                ? "Checking..."
                : health?.dependencies.queue.durable
                  ? "BullMQ + Redis"
                  : "Dev Fallback"}
            </span>
            {health ? (
              <StatusBadge tone={health.dependencies.queue.durable ? "success" : "warning"}>
                {health.dependencies.queue.durable ? "Durable" : "Non-durable"}
              </StatusBadge>
            ) : null}
          </div>
          <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
            {health?.dependencies.queue.message ?? "Checking BullMQ / Redis connectivity."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Truthfulness Guard
            </span>
            <ShieldCheck
              className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xl font-semibold">Verified</span>
            <StatusBadge tone="neutral">No Fake Metrics</StatusBadge>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Demo mode is explicitly labelled and never fabricates live publish status or analytics.
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Phase 1 Foundation Checklist
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Core monorepo scaffolding is live. Subsequent phases unlock authentication, Drive media,
            AI Studio, and verified social platform adapters.
          </p>

          <ul className="mt-4 space-y-3 text-sm">
            {[
              "npm workspaces monorepo: shared, server, worker, and client packages",
              "Express /api/v1 REST server with Helmet, CORS allowlist, Pino logging, and Zod env validation",
              "Standalone BullMQ worker process with explicit non-durable local development fallback",
              "Responsive AppShell with deep-navy sidebar, accessible native <dialog> drawer/modals, and dark mode",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-6 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/30">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-600/10 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Studio Preview
          </div>
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Provider-Agnostic AI Workflow
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Generate platform-tailored captions, hashtags, and campaign ideas with human review
            before publishing. Server-side keys only.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/ai-studio"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Inspect AI Studio
            </Link>
            <Link
              to="/accounts"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Platform Setup
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
