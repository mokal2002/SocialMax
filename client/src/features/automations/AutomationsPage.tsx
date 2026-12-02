import { Pause, Play, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { StatusBadge } from "../../components/ui/StatusBadge";

export function AutomationsPage() {
  const [showDemo, setShowDemo] = useState(true);
  const [paused, setPaused] = useState(true);
  const [approvalRequired, setApprovalRequired] = useState(true);
  const [autoPublish, setAutoPublish] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Automations
          </h1>
          <StatusBadge tone="indigo">Phase 12</StatusBadge>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Recurring content rules with human approval ON by default and Owner/Admin-gated
          auto-publish.
        </p>
      </div>

      <DemoBanner
        title="Automation Runner Unlocks in Phase 12"
        description="All automation runs are auditable and respect workspace timezone and quiet hours."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Weekly Product Tips Workflow
              </h2>
              <StatusBadge tone="indigo">DEMO RULE</StatusBadge>
              <StatusBadge tone={paused ? "warning" : "success"}>
                {paused ? "Paused" : "Active (Demo)"}
              </StatusBadge>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Every Monday at 09:00 UTC • Quiet hours 22:00–07:00
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" /> Resume Demo Rule
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause Demo Rule
              </>
            )}
          </button>
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm dark:border-slate-800">
            <span className="flex items-center gap-2 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Human Approval Required (Default ON)
            </span>
            <input
              type="checkbox"
              checked={approvalRequired}
              onChange={(e) => {
                setApprovalRequired(e.target.checked);
                if (e.target.checked) setAutoPublish(false);
              }}
              className="h-4 w-4 accent-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm dark:border-slate-800">
            <span className="font-medium">Auto-Publish (Default OFF)</span>
            <input
              type="checkbox"
              checked={autoPublish}
              onChange={(e) => {
                setAutoPublish(e.target.checked);
                if (e.target.checked) setApprovalRequired(false);
              }}
              className="h-4 w-4 accent-indigo-600"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
