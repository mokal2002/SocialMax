import { zodResolver } from "@hookform/resolvers/zod";
import {
  InviteMemberInputSchema,
  UpdateWorkspaceInputSchema,
  type InviteMemberInput,
  type UpdateWorkspaceInput,
  type WorkspaceMemberSummary,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Shield, Trash2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
  ApiClientError,
  deleteWorkspaceApi,
  fetchWorkspaceAuditLogs,
  fetchWorkspaceMembers,
  inviteWorkspaceMemberApi,
  removeWorkspaceMemberApi,
  updateWorkspaceApi,
  updateWorkspaceMemberRoleApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { IntegrationsConfigSection } from "./IntegrationsConfigSection";

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, refreshSession } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canManage = activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<WorkspaceMemberSummary | null>(null);
  const [deleteWorkspaceModalOpen, setDeleteWorkspaceModalOpen] = useState(false);

  const workspaceForm = useForm<UpdateWorkspaceInput>({
    resolver: zodResolver(UpdateWorkspaceInputSchema),
    defaultValues: {
      name: activeWorkspace?.name ?? "",
      timezone: activeWorkspace?.timezone ?? "UTC",
      brandVoice: activeWorkspace?.brandVoice ?? "",
      brandGuidelines: activeWorkspace?.brandGuidelines ?? "",
    },
  });

  useEffect(() => {
    if (activeWorkspace) {
      workspaceForm.reset({
        name: activeWorkspace.name,
        timezone: activeWorkspace.timezone,
        brandVoice: activeWorkspace.brandVoice,
        brandGuidelines: activeWorkspace.brandGuidelines,
      });
    }
  }, [activeWorkspace, workspaceForm]);

  const inviteForm = useForm({
    resolver: zodResolver(InviteMemberInputSchema),
    defaultValues: { email: "", role: "editor" as const },
  });

  const membersQuery = useQuery({
    queryKey: ["workspace-members", workspaceId],
    queryFn: () => fetchWorkspaceMembers(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const auditLogsQuery = useQuery({
    queryKey: ["workspace-audit-logs", workspaceId],
    queryFn: () => fetchWorkspaceAuditLogs(workspaceId!),
    enabled: Boolean(workspaceId && canManage),
  });

  if (!activeWorkspace || !workspaceId) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        Select or create a workspace to manage settings.
      </div>
    );
  }

  const onSaveWorkspace = async (values: UpdateWorkspaceInput) => {
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      await updateWorkspaceApi(workspaceId, values);
      await refreshSession();
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      setSaveMessage("Workspace settings updated.");
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : "Failed to update workspace settings.",
      );
    }
  };

  const onInviteMember = async (values: InviteMemberInput) => {
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      await inviteWorkspaceMemberApi(workspaceId, values);
      inviteForm.reset({ email: "", role: "editor" });
      await queryClient.invalidateQueries({ queryKey: ["workspace-members", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      setSaveMessage("Member added to workspace.");
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to invite member.");
    }
  };

  const handleRoleChange = async (memberId: string, role: "admin" | "editor" | "viewer") => {
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      await updateWorkspaceMemberRoleApi(workspaceId, memberId, { role });
      await queryClient.invalidateQueries({ queryKey: ["workspace-members", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      setSaveMessage("Member role updated.");
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to update role.");
    }
  };

  const confirmRemoveMember = async () => {
    if (!memberToRemove) return;
    setSaveMessage(null);
    setErrorMessage(null);
    try {
      await removeWorkspaceMemberApi(workspaceId, memberToRemove.id);
      setMemberToRemove(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-members", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      setSaveMessage("Member removed from workspace.");
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to remove member.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Workspace Settings
            </h1>
            <StatusBadge tone="indigo">{activeWorkspace.role}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage workspace profile, brand voice guidelines, team roles, and audit logs.
          </p>
        </div>
      </div>

      {saveMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{saveMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Workspace & Brand Voice
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {canManage
              ? "Changes apply across this workspace and guide AI Studio outputs."
              : "Only Owners and Admins can modify workspace settings."}
          </p>

          <form onSubmit={workspaceForm.handleSubmit(onSaveWorkspace)} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="ws-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Workspace Name
              </label>
              <input
                id="ws-name"
                type="text"
                disabled={!canManage}
                {...workspaceForm.register("name")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="ws-timezone"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Timezone (IANA)
              </label>
              <input
                id="ws-timezone"
                type="text"
                disabled={!canManage}
                {...workspaceForm.register("timezone")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                placeholder="UTC or America/New_York"
              />
            </div>

            <div>
              <label
                htmlFor="ws-voice"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Brand Voice
              </label>
              <input
                id="ws-voice"
                type="text"
                disabled={!canManage}
                {...workspaceForm.register("brandVoice")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                placeholder="e.g. Clear, authoritative, approachable"
              />
            </div>

            <div>
              <label
                htmlFor="ws-guidelines"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Content Guidelines
              </label>
              <textarea
                id="ws-guidelines"
                rows={3}
                disabled={!canManage}
                {...workspaceForm.register("brandGuidelines")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                placeholder="Topics to avoid, formatting conventions, CTA style..."
              />
            </div>

            {canManage ? (
              <button
                type="submit"
                disabled={workspaceForm.formState.isSubmitting}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {workspaceForm.formState.isSubmitting ? "Saving..." : "Save Workspace"}
              </button>
            ) : null}
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Team Members & Roles
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Role-based access control enforced on every server endpoint.
          </p>

          {canManage ? (
            <form
              onSubmit={inviteForm.handleSubmit(onInviteMember)}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                placeholder="teammate@company.com"
                {...inviteForm.register("email")}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <select
                aria-label="Member role"
                {...inviteForm.register("role")}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="admin">Admin</option>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="submit"
                disabled={inviteForm.formState.isSubmitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Add
              </button>
            </form>
          ) : null}

          <div className="mt-4 space-y-2.5">
            {membersQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading members...</p>
            ) : (
              (membersQuery.data ?? []).map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{member.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{member.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {member.role === "owner" || !canManage ? (
                      <StatusBadge tone="neutral">{member.role}</StatusBadge>
                    ) : (
                      <>
                        <select
                          aria-label={`Role for ${member.name}`}
                          value={member.role}
                          onChange={(e) =>
                            void handleRoleChange(
                              member.id,
                              e.target.value as "admin" | "editor" | "viewer",
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="admin">admin</option>
                          <option value="editor">editor</option>
                          <option value="viewer">viewer</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setMemberToRemove(member)}
                          aria-label={`Remove ${member.name}`}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {canManage ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Workspace Audit Log
            </h2>
          </div>
          <div className="mt-4 space-y-2 text-xs">
            {(auditLogsQuery.data ?? []).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                  {log.action}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
            {auditLogsQuery.data?.length === 0 ? (
              <p className="text-slate-500">No audit events recorded yet.</p>
            ) : null}
          </div>
        </section>
      ) : null}

      <ModalDialog
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        title="Remove Workspace Member?"
        description={`Are you sure you want to remove ${memberToRemove?.name ?? ""} from ${activeWorkspace.name}?`}
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setMemberToRemove(null)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmRemoveMember()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Remove Member
          </button>
        </div>
      </ModalDialog>

      <IntegrationsConfigSection
        workspaceId={workspaceId}
        canManage={canManage}
        onSuccess={(msg) => {
          setErrorMessage(null);
          setSaveMessage(msg);
        }}
        onError={(msg) => {
          setSaveMessage(null);
          setErrorMessage(msg);
        }}
      />

      {activeWorkspace.role === "owner" ? (
        <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6 dark:border-rose-900/60 dark:bg-rose-950/20">
          <h2 className="text-base font-semibold text-rose-900 dark:text-rose-200">
            Privacy & Data Deletion
          </h2>
          <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
            Permanently delete this workspace and all associated posts, media metadata, encrypted
            credentials, AI jobs, automations, and audit logs.
          </p>
          <button
            type="button"
            onClick={() => setDeleteWorkspaceModalOpen(true)}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700"
          >
            Delete Workspace & All Data
          </button>
        </section>
      ) : null}

      <ModalDialog
        open={deleteWorkspaceModalOpen}
        onClose={() => setDeleteWorkspaceModalOpen(false)}
        title="Permanently Delete Workspace?"
        description={`This will permanently delete "${activeWorkspace.name}" and all its data. This action cannot be undone.`}
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setDeleteWorkspaceModalOpen(false)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                await deleteWorkspaceApi(workspaceId);
                setDeleteWorkspaceModalOpen(false);
                await refreshSession();
              } catch (err) {
                setErrorMessage(
                  err instanceof ApiClientError ? err.message : "Failed to delete workspace.",
                );
              }
            }}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Permanently Delete
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
