import { CheckCircle2, KeyRound, Share2 } from "lucide-react";
import { useState } from "react";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { SOCIAL_PLATFORM_CATALOG, type PlatformCatalogItem } from "../demo/demoData";

export function SocialAccountsPage() {
  const [showDemo, setShowDemo] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformCatalogItem | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Social Accounts
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Official OAuth integrations and per-account capability registry. Passwords are never
            collected.
          </p>
        </div>
      </div>

      <DemoBanner
        title="Platform OAuth Adapters (Phase 8)"
        description="Live OAuth flows require developer app credentials and platform review. Demo preview labels sample profiles clearly and never fakes live publishing."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SOCIAL_PLATFORM_CATALOG.map((platform) => {
          const isDemoConnected =
            showDemo && ["instagram", "linkedin", "youtube"].includes(platform.id);

          return (
            <article
              key={platform.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {platform.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {platform.accountTypes}
                      </p>
                    </div>
                  </div>

                  {isDemoConnected ? (
                    <StatusBadge tone="indigo">DEMO SAMPLE</StatusBadge>
                  ) : (
                    <StatusBadge tone="warning">Setup Required</StatusBadge>
                  )}
                </div>

                {isDemoConnected ? (
                  <div className="mt-3 rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-3 py-2 text-xs text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-200">
                    Sample Profile: <strong>@acme_studio_demo</strong> (read-only demo preview)
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {platform.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {platform.requiredEnv.length} env keys
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform(platform)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Setup Checklist
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <ModalDialog
        open={Boolean(selectedPlatform)}
        onClose={() => setSelectedPlatform(null)}
        title={`${selectedPlatform?.name ?? ""} Setup Checklist`}
        description={selectedPlatform?.accountTypes}
      >
        {selectedPlatform ? (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">{selectedPlatform.notes}</p>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Required Server Environment Variables
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedPlatform.requiredEnv.map((envVar) => (
                  <code
                    key={envVar}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {envVar}
                  </code>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Supported Capabilities (Once Approved)
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {selectedPlatform.capabilities.map((cap) => (
                  <li key={cap} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </ModalDialog>
    </div>
  );
}
