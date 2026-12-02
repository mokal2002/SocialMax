import { AlertCircle, Inbox } from "lucide-react";
import { useState } from "react";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { DEMO_INBOX_ITEMS } from "../demo/demoData";

export function InboxPage() {
  const [showDemo, setShowDemo] = useState(true);
  const [platformFilter, setPlatformFilter] = useState("all");

  const items = DEMO_INBOX_ITEMS.filter(
    (item) => platformFilter === "all" || item.platform === platformFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Unified Inbox
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Comments, mentions, and messages where supported by connected platform permissions.
          </p>
        </div>

        <select
          aria-label="Filter inbox by platform"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="all">All platforms</option>
          <option value="Instagram">Instagram</option>
          <option value="LinkedIn">LinkedIn</option>
        </select>
      </div>

      <DemoBanner
        title="Inbox Sync Unlocks in Phase 11"
        description="Reply actions are only enabled for accounts whose verified OAuth scopes support comment/message replies."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      {showDemo ? (
        <div className="space-y-3">
          {items.map((msg) => (
            <div
              key={msg.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {msg.author}
                  </span>
                  <StatusBadge tone="neutral">{msg.platform}</StatusBadge>
                  <StatusBadge tone="indigo">DEMO</StatusBadge>
                </div>
                <span className="text-xs text-slate-500">{msg.time}</span>
              </div>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{msg.preview}</p>
              {!msg.replySupported ? (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Reply capability unavailable without Community Management API approval.
                  </span>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title="No inbox conversations"
          description="Connect a supported social account in Phase 8+ to sync comments and mentions."
        />
      )}
    </div>
  );
}
