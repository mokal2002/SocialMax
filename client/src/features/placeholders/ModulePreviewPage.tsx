import { ArrowLeft, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/ui/StatusBadge";

interface ModulePreviewPageProps {
  title: string;
  phase: string;
  summary: string;
  plannedCapabilities: string[];
  requiredCredentials?: string[];
}

export function ModulePreviewPage({
  title,
  phase,
  summary,
  plannedCapabilities,
  requiredCredentials = [],
}: ModulePreviewPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
            <StatusBadge tone="indigo">{phase}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{summary}</p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Overview
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Planned Module Scope
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Routed and verified in Phase 1 shell; live CRUD & adapters unlock in {phase}.
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {plannedCapabilities.map((cap) => (
              <li key={cap}>{cap}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              External Configuration & Truthfulness Policy
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            SocialMax never fabricates connected accounts, published statuses, or live analytics.
            Where external API keys or app reviews are absent, an explicit Demo Mode or Setup
            Checklist is shown.
          </p>
          {requiredCredentials.length > 0 ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Required Server Environment Keys
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {requiredCredentials.map((cred) => (
                  <code
                    key={cred}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {cred}
                  </code>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
