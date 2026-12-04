import type { AutomationSummary } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause, PenSquare, Play, Plus, ShieldCheck, Trash2, Zap } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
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
  const [ruleToDelete, setRuleToDelete] = useState<AutomationSummary | null>(null);

  const automationsQuery = useQuery({
    queryKey: ["workspace-automations", workspaceId],
    queryFn: () => fetchWorkspaceAutomations(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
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
      toast.success("Automation rule created.");
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to create automation.");
    }
  };

  const handleToggle = async (rule: AutomationSummary) => {
    if (!workspaceId) return;
    try {
      await toggleAutomationApi(workspaceId, rule.id, !rule.enabled);
      toast.success(rule.enabled ? "Automation paused." : "Automation resumed.");
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to update automation.");
    }
  };

  const handleRunNow = async (rule: AutomationSummary) => {
    if (!workspaceId) return;
    try {
      await runAutomationNowApi(workspaceId, rule.id);
      toast.success(`Triggered "${rule.name}".`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to run automation.");
    }
  };

  const confirmDelete = async () => {
    if (!workspaceId || !ruleToDelete) return;
    try {
      await deleteAutomationApi(workspaceId, ruleToDelete.id);
      toast.success(`Deleted "${ruleToDelete.name}".`);
      setRuleToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-automations", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete automation.");
    }
  };

  const rules = automationsQuery.data?.automations ?? [];
  const runs = automationsQuery.data?.runs ?? [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Engage & Automate"
        title="Automations"
        description="Rule-based content workflows with human approval enabled by default."
      />

      {canEdit ? (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleCreate} className="grid gap-3 md:grid-cols-12">
              <Input
                type="text"
                required
                placeholder="Rule name (e.g. Weekly Tips)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="md:col-span-3"
              />
              <Input
                type="text"
                required
                placeholder="Topic / content plan..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="md:col-span-5"
              />
              <div className="flex flex-wrap gap-2 sm:flex-nowrap md:col-span-4">
                <Select
                  value={approvalMode}
                  onValueChange={(v) => setApprovalMode(v as "approval_required" | "auto_publish")}
                >
                  <SelectTrigger
                    aria-label="Approval mode"
                    className="min-w-[165px] flex-1 whitespace-nowrap"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="approval_required">Approval Required</SelectItem>
                    {canAdmin ? <SelectItem value="auto_publish">Auto-Publish</SelectItem> : null}
                  </SelectContent>
                </Select>
                <Button type="submit" size="sm" className="h-9 shrink-0">
                  <Plus />
                  <span>Create</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {rules.length === 0 ? (
        <EmptyState
          icon={<Zap className="h-5 w-5" />}
          title="No automation rules yet"
          description="Create a recurring content rule above to generate drafts for approval."
        />
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <Card key={rule.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{rule.name}</span>
                    <Badge variant={rule.enabled ? "success" : "warning"}>
                      {rule.enabled ? "Active" : "Paused"}
                    </Badge>
                    <Badge variant="accent">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {rule.approvalMode === "auto_publish" ? "Auto-Publish" : "Approval Required"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Topic: {rule.topic} · Quiet hours: {rule.quietHoursStart}–{rule.quietHoursEnd} (
                    {rule.timezone})
                  </p>
                </div>

                {canEdit ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleToggle(rule)}
                    >
                      {rule.enabled ? (
                        <>
                          <Pause /> <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play /> <span>Resume</span>
                        </>
                      )}
                    </Button>
                    <Button type="button" size="sm" onClick={() => void handleRunNow(rule)}>
                      Run Now
                    </Button>
                    {canAdmin ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setRuleToDelete(rule)}
                        aria-label={`Delete ${rule.name}`}
                        className="h-8 w-8 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Auditable Run History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {runs.map((run) => (
            <div
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2.5"
            >
              <span className="font-medium">{run.logs.join(" ")}</span>
              <div className="flex items-center gap-2">
                {run.generatedPostId ? (
                  <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                    <Link to="/composer" state={{ loadPostId: run.generatedPostId }}>
                      <PenSquare className="h-3 w-3" />
                      <span>Open Post</span>
                    </Link>
                  </Button>
                ) : null}
                <Badge variant={run.status === "completed" ? "success" : "warning"}>
                  {run.status}
                </Badge>
              </div>
            </div>
          ))}
          {runs.length === 0 ? (
            <p className="text-muted-foreground">No automation runs recorded yet.</p>
          ) : null}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(ruleToDelete)}
        onOpenChange={(open) => (!open ? setRuleToDelete(null) : undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Automation Rule?</DialogTitle>
            <DialogDescription>Delete &ldquo;{ruleToDelete?.name ?? ""}&rdquo;?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRuleToDelete(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmDelete()}>
              Delete Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
