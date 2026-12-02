import type { AutomationSummary } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Pause, Play, Plus, ShieldCheck, Trash2, Zap } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "../../components/ui/EmptyState";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
  ApiClientError,
  createAutomationApi,
  deleteAutomationApi,
  fetchWorkspaceAutomations,
  runAutomationNowApi,
  toggleAutomationApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";

export function AutomationsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canEdit =
    activeWorkspace?.role === "owner" ||
    activeWorkspace?.role === "admin" ||
    activeWorkspace?.role === "editor";
  const canAdmin = activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [approvalMode, setApprovalMode] = useState<"approval_required" | "auto_publish">(
    "approval_required",
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ruleToDelete, setRuleToDelete] = useState<AutomationSummary | null>(null);

  const automationsQuery = useQuery({
    queryKey: ["workspace-automations", workspaceId],
    queryFn: () => fetchWorkspaceAutomations(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setErrorMsg(null);
    try {
      await createAutomationApi(workspaceId, {
        name,
        topic,
        platforms: ["linkedin"],
        scheduleCron: "0 9 * * 1",
        timezone: activeWorkspace?.timezone ?? "UTC",
        quietHoursStart: "22:00",
        quietHoursEnd: "07:00",
        useAiText: true,
        useAiMedia: false,
        approvalMode,
      });
      setName("");
      setTopic("");
      setApprovalMode("approval_required");
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to create automation.");
    }
  };

  const handleToggle = async (rule: AutomationSummary) => {
    if (!workspaceId) return;
    setErrorMsg(null);
    try {
      await toggleAutomationApi(workspaceId, rule.id, !rule.enabled);
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to update automation.");
    }
  };

  const handleRunNow = async (rule: AutomationSummary) => {
    if (!workspaceId) return;
    setErrorMsg(null);
    try {
      await runAutomationNowApi(workspaceId, rule.id);
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to run automation.");
    }
  };

  const confirmDelete = async () => {
    if (!workspaceId || !ruleToDelete) return;
    try {
      await deleteAutomationApi(workspaceId, ruleToDelete.id);
      setRuleToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to delete automation.");
    }
  };

  const rules = automationsQuery.data?.automations ?? [];
  const runs = automationsQuery.data?.runs ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Automations
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Rule-based content workflows. Human approval is ON by default; auto-publish requires Owner
          or Admin role.
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {canEdit ? (
        <form
          onSubmit={handleCreate}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <input
            type="text"
            required
            placeholder="Rule name (e.g. Weekly Tips)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            type="text"
            required
            placeholder="Topic / content plan..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm lg:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex gap-2">
            <select
              aria-label="Approval mode"
              value={approvalMode}
              onChange={(e) =>
                setApprovalMode(e.target.value as "approval_required" | "auto_publish")
              }
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="approval_required">Approval Required</option>
              {canAdmin ? <option value="auto_publish">Auto-Publish</option> : null}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create
            </button>
          </div>
        </form>
      ) : null}

      {rules.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No automation rules yet"
          description="Create a recurring content rule above to generate drafts for approval."
        />
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{rule.name}</span>
                  <StatusBadge tone={rule.enabled ? "success" : "warning"}>
                    {rule.enabled ? "Active" : "Paused"}
                  </StatusBadge>
                  <StatusBadge tone="indigo">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    {rule.approvalMode}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Topic: {rule.topic} • Quiet hours: {rule.quietHoursStart}–{rule.quietHoursEnd} (
                  {rule.timezone})
                </p>
              </div>

              {canEdit ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggle(rule)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    {rule.enabled ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" /> Resume
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRunNow(rule)}
                    className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    Run Now
                  </button>
                  {canAdmin ? (
                    <button
                      type="button"
                      onClick={() => setRuleToDelete(rule)}
                      aria-label={`Delete ${rule.name}`}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Auditable Run History
        </h2>
        <div className="mt-4 space-y-2 text-xs">
          {runs.map((run) => (
            <div
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div>
                <span className="font-medium text-slate-900 dark:text-white">
                  {run.logs.join(" ")}
                </span>
              </div>
              <StatusBadge tone={run.status === "completed" ? "success" : "warning"}>
                {run.status}
              </StatusBadge>
            </div>
          ))}
          {runs.length === 0 ? (
            <p className="text-slate-500">No automation runs recorded yet.</p>
          ) : null}
        </div>
      </section>

      <ModalDialog
        open={Boolean(ruleToDelete)}
        onClose={() => setRuleToDelete(null)}
        title="Delete Automation Rule?"
        description={`Delete "${ruleToDelete?.name ?? ""}"?`}
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setRuleToDelete(null)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Delete Rule
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
