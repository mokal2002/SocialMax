import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Inbox, Send } from "lucide-react";
import { useState } from "react";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { EmptyState } from "../../components/ui/EmptyState";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
  ApiClientError,
  fetchWorkspaceInbox,
  replyInboxItemApi,
  resolveInboxItemApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { DEMO_INBOX_ITEMS } from "../demo/demoData";

export function InboxPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const [showDemo, setShowDemo] = useState(false);
  const [platformFilter, setPlatformFilter] = useState("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inboxQuery = useQuery({
    queryKey: ["workspace-inbox", workspaceId, platformFilter],
    queryFn: () => fetchWorkspaceInbox(workspaceId!, platformFilter),
    enabled: Boolean(workspaceId),
  });

  const liveItems = inboxQuery.data ?? [];
  const hasLiveItems = liveItems.length > 0;

  const handleResolve = async (itemId: string) => {
    if (!workspaceId) return;
    setErrorMsg(null);
    try {
      await resolveInboxItemApi(workspaceId, itemId);
      await queryClient.invalidateQueries({ queryKey: ["workspace-inbox", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to resolve item.");
    }
  };

  const handleReply = async (itemId: string) => {
    if (!workspaceId) return;
    const text = replyDrafts[itemId]?.trim();
    if (!text) return;
    setErrorMsg(null);
    try {
      await replyInboxItemApi(workspaceId, itemId, text);
      setReplyDrafts((prev) => ({ ...prev, [itemId]: "" }));
      await queryClient.invalidateQueries({ queryKey: ["workspace-inbox", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to send reply.");
    }
  };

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
          <option value="instagram">Instagram</option>
          <option value="facebook_page">Facebook Pages</option>
          <option value="linkedin">LinkedIn</option>
        </select>
      </div>

      {!hasLiveItems ? (
        <DemoBanner
          title="No Live Inbox Conversations Yet"
          description="Reply actions are strictly enabled only for accounts whose granted OAuth scopes support replies."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {hasLiveItems ? (
        <div className="space-y-3">
          {liveItems.map((msg) => (
            <div
              key={msg.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {msg.authorName}
                  </span>
                  <StatusBadge tone="neutral">{msg.provider}</StatusBadge>
                  <StatusBadge tone={msg.status === "resolved" ? "success" : "indigo"}>
                    {msg.status}
                  </StatusBadge>
                </div>
                {msg.status !== "resolved" ? (
                  <button
                    type="button"
                    onClick={() => void handleResolve(msg.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Resolve
                  </button>
                ) : null}
              </div>

              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{msg.body}</p>

              {msg.replySupported ? (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={replyDrafts[msg.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReply(msg.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Reply
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Reply capability unavailable for this account&apos;s granted permissions.
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : showDemo ? (
        <div className="space-y-3">
          {DEMO_INBOX_ITEMS.map((msg) => (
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
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title="No inbox conversations"
          description="Connect a supported social account to sync comments and mentions."
        />
      )}
    </div>
  );
}
