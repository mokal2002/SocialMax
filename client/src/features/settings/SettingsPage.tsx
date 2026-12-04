import { zodResolver } from "@hookform/resolvers/zod";
import {
  InviteMemberInputSchema,
  UpdateWorkspaceInputSchema,
  type InviteMemberInput,
  type UpdateWorkspaceInput,
  type WorkspaceMemberSummary,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Shield, Trash2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Skeleton } from "../../components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Textarea } from "../../components/ui/textarea";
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
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Select or create a workspace to manage settings.
        </CardContent>
      </Card>
    );
  }

  const onSaveWorkspace = async (values: UpdateWorkspaceInput) => {
    try {
      await updateWorkspaceApi(workspaceId, values);
      await refreshSession();
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      toast.success("Workspace settings updated.");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to update workspace settings.",
      );
    }
  };

  const onInviteMember = async (values: InviteMemberInput) => {
    try {
      await inviteWorkspaceMemberApi(workspaceId, values);
      inviteForm.reset({ email: "", role: "editor" });
      await queryClient.invalidateQueries({ queryKey: ["workspace-members", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      toast.success("Member added to workspace.");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to invite member.");
    }
  };

  const handleRoleChange = async (memberId: string, role: "admin" | "editor" | "viewer") => {
    try {
      await updateWorkspaceMemberRoleApi(workspaceId, memberId, { role });
      await queryClient.invalidateQueries({ queryKey: ["workspace-members", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      toast.success("Member role updated.");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to update role.");
    }
  };

  const confirmRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      await removeWorkspaceMemberApi(workspaceId, memberToRemove.id);
      setMemberToRemove(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-members", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] });
      toast.success("Member removed from workspace.");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to remove member.");
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="System"
        title="Workspace Settings"
        description="Manage workspace profile, brand voice guidelines, API credentials, team roles, and audit logs."
        badge={
          <Badge variant="accent" className="capitalize">
            {activeWorkspace.role}
          </Badge>
        }
      />

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 sm:w-fit">
          <TabsTrigger value="general">General &amp; Brand</TabsTrigger>
          <TabsTrigger value="integrations">API &amp; OAuth Keys</TabsTrigger>
          <TabsTrigger value="team">Team &amp; Roles</TabsTrigger>
          {canManage ? <TabsTrigger value="audit">Audit Log</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Workspace & Brand Voice</CardTitle>
              <CardDescription>
                {canManage
                  ? "Changes apply across this workspace and guide AI Studio outputs."
                  : "Only Owners and Admins can modify workspace settings."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={workspaceForm.handleSubmit(onSaveWorkspace)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="ws-name">Workspace Name</Label>
                  <Input id="ws-name" disabled={!canManage} {...workspaceForm.register("name")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ws-timezone">Timezone (IANA)</Label>
                  <Input
                    id="ws-timezone"
                    disabled={!canManage}
                    placeholder="UTC or America/New_York"
                    {...workspaceForm.register("timezone")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ws-voice">Brand Voice</Label>
                  <Input
                    id="ws-voice"
                    disabled={!canManage}
                    placeholder="e.g. Clear, authoritative, approachable"
                    {...workspaceForm.register("brandVoice")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ws-guidelines">Content Guidelines</Label>
                  <Textarea
                    id="ws-guidelines"
                    rows={3}
                    disabled={!canManage}
                    placeholder="Topics to avoid, formatting conventions, CTA style..."
                    {...workspaceForm.register("brandGuidelines")}
                  />
                </div>

                {canManage ? (
                  <Button type="submit" disabled={workspaceForm.formState.isSubmitting}>
                    {workspaceForm.formState.isSubmitting ? "Saving..." : "Save Workspace"}
                  </Button>
                ) : null}
              </form>
            </CardContent>
          </Card>

          {activeWorkspace.role === "owner" ? (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardHeader>
                <CardTitle className="text-destructive">Privacy & Data Deletion</CardTitle>
                <CardDescription>
                  Permanently delete this workspace and all associated posts, media metadata,
                  encrypted credentials, AI jobs, automations, and audit logs.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteWorkspaceModalOpen(true)}
                >
                  Delete Workspace & All Data
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="team">
          <Card>
            <CardHeader>
              <CardTitle>Team Members & Roles</CardTitle>
              <CardDescription>
                Role-based access control enforced on every server endpoint.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {canManage ? (
                <form
                  onSubmit={inviteForm.handleSubmit(onInviteMember)}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <Input
                    type="email"
                    placeholder="teammate@company.com"
                    className="flex-1"
                    {...inviteForm.register("email")}
                  />
                  <Select
                    value={inviteForm.watch("role")}
                    onValueChange={(v) =>
                      inviteForm.setValue("role", v as "admin" | "editor" | "viewer")
                    }
                  >
                    <SelectTrigger aria-label="Member role" className="w-full sm:w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button type="submit" disabled={inviteForm.formState.isSubmitting}>
                    <UserPlus />
                    <span>Add</span>
                  </Button>
                </form>
              ) : null}

              <div className="space-y-2.5">
                {membersQuery.isLoading ? (
                  <Skeleton className="h-14 w-full" />
                ) : (
                  (membersQuery.data ?? []).map((member) => (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-xs text-muted-foreground">{member.email}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {member.role === "owner" || !canManage ? (
                          <Badge variant="secondary" className="capitalize">
                            {member.role}
                          </Badge>
                        ) : (
                          <>
                            <Select
                              value={member.role}
                              onValueChange={(v) =>
                                void handleRoleChange(member.id, v as "admin" | "editor" | "viewer")
                              }
                            >
                              <SelectTrigger
                                aria-label={`Role for ${member.name}`}
                                className="h-8 w-28 text-xs"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">admin</SelectItem>
                                <SelectItem value="editor">editor</SelectItem>
                                <SelectItem value="viewer">viewer</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setMemberToRemove(member)}
                              aria-label={`Remove ${member.name}`}
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations">
          <IntegrationsConfigSection
            workspaceId={workspaceId}
            canManage={canManage}
            onSuccess={(msg) => toast.success(msg)}
            onError={(msg) => toast.error(msg)}
          />
        </TabsContent>

        {canManage ? (
          <TabsContent value="audit">
            <Card>
              <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
                <CardTitle>Workspace Audit Log</CardTitle>
              </CardHeader>
              <CardContent>
                {(auditLogsQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No audit events recorded yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Action</TableHead>
                        <TableHead className="text-right">Timestamp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(auditLogsQuery.data ?? []).map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-mono text-xs font-medium">
                            {log.action}
                          </TableCell>
                          <TableCell className="text-right text-xs text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
      </Tabs>

      <Dialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => (!open ? setMemberToRemove(null) : undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Workspace Member?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove {memberToRemove?.name ?? ""} from{" "}
              {activeWorkspace.name}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setMemberToRemove(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmRemoveMember()}>
              Remove Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteWorkspaceModalOpen} onOpenChange={setDeleteWorkspaceModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Permanently Delete Workspace?</DialogTitle>
            <DialogDescription>
              This will permanently delete &ldquo;{activeWorkspace.name}&rdquo; and all its data.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteWorkspaceModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                try {
                  await deleteWorkspaceApi(workspaceId);
                  setDeleteWorkspaceModalOpen(false);
                  toast.success("Workspace deleted.");
                  await refreshSession();
                } catch (err) {
                  toast.error(
                    err instanceof ApiClientError ? err.message : "Failed to delete workspace.",
                  );
                }
              }}
            >
              Permanently Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
