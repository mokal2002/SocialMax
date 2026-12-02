import {
  PLATFORM_CAPABILITY_RULES,
  validateVariantAgainstPlatformRules,
  type PostSummary,
  type SocialProvider,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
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
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Separator } from "../../components/ui/separator";
import { Textarea } from "../../components/ui/textarea";
import {
  ApiClientError,
  approvePostApi,
  cancelPostScheduleApi,
  createPostApi,
  deletePostApi,
  fetchPublishJobs,
  fetchWorkspaceMedia,
  fetchWorkspacePosts,
  publishPostNowApi,
  rejectPostApi,
  schedulePostApi,
  submitPostApprovalApi,
  updatePostApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";

const COMPOSER_PLATFORMS: SocialProvider[] = [
  "instagram",
  "facebook_page",
  "linkedin",
  "x",
  "youtube",
  "tiktok",
];

export function ComposerPage() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canEdit =
    activeWorkspace?.role === "owner" ||
    activeWorkspace?.role === "admin" ||
    activeWorkspace?.role === "editor";
  const canApprove = activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const initialDraft = (location.state as { initialCaption?: string } | null)?.initialCaption ?? "";

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [title, setTitle] = useState("Untitled Campaign Post");
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialProvider[]>([
    "linkedin",
    "instagram",
  ]);
  const [activePreviewPlatform, setActivePreviewPlatform] = useState<SocialProvider>("linkedin");
  const [baseCaption, setBaseCaption] = useState(initialDraft);
  const [variantOverrides, setVariantOverrides] = useState<Record<string, string>>({});
  const [variantMediaMap, setVariantMediaMap] = useState<Record<string, string[]>>({});
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<PostSummary | null>(null);
  const [saving, setSaving] = useState(false);

  const postsQuery = useQuery({
    queryKey: ["workspace-posts", workspaceId],
    queryFn: () => fetchWorkspacePosts(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const mediaQuery = useQuery({
    queryKey: ["workspace-media", workspaceId],
    queryFn: () => fetchWorkspaceMedia(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const publishJobsQuery = useQuery({
    queryKey: ["publish-jobs", workspaceId],
    queryFn: () => fetchPublishJobs(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const [scheduleDatetime, setScheduleDatetime] = useState(() => {
    const d = new Date(Date.now() + 3600_000);
    return d.toISOString().slice(0, 16);
  });

  const mediaById = new Map((mediaQuery.data ?? []).map((m) => [m.id, m]));

  const togglePlatform = (id: SocialProvider) => {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      if (next.length > 0 && !next.includes(activePreviewPlatform)) {
        setActivePreviewPlatform(next[0]!);
      }
      return next;
    });
  };

  const resetComposer = () => {
    setEditingPostId(null);
    setTitle("Untitled Campaign Post");
    setSelectedPlatforms(["linkedin", "instagram"]);
    setActivePreviewPlatform("linkedin");
    setBaseCaption("");
    setVariantOverrides({});
    setVariantMediaMap({});
  };

  const loadPostIntoEditor = (post: PostSummary) => {
    setEditingPostId(post.id);
    setTitle(post.title);
    const providers = post.variants.map((v) => v.provider);
    setSelectedPlatforms(providers.length > 0 ? providers : ["linkedin"]);
    setActivePreviewPlatform(providers[0] ?? "linkedin");
    setBaseCaption(post.variants[0]?.caption ?? "");
    const overrides: Record<string, string> = {};
    const mediaMap: Record<string, string[]> = {};
    for (const v of post.variants) {
      overrides[v.provider] = v.caption;
      mediaMap[v.provider] = v.mediaAssetIds;
    }
    setVariantOverrides(overrides);
    setVariantMediaMap(mediaMap);
    toast.info(`Loaded "${post.title}" (${post.status}).`);
  };

  const buildVariantsPayload = () =>
    selectedPlatforms.map((provider) => ({
      provider,
      socialAccountId: null,
      caption: variantOverrides[provider] ?? baseCaption,
      hashtags: [],
      mediaAssetIds: variantMediaMap[provider] ?? [],
    }));

  const handleSaveDraft = async (): Promise<PostSummary | null> => {
    if (!workspaceId) return null;
    if (selectedPlatforms.length === 0) {
      toast.error("Select at least one target platform.");
      return null;
    }
    setSaving(true);
    try {
      const variants = buildVariantsPayload();
      const saved = editingPostId
        ? await updatePostApi(workspaceId, editingPostId, { title, variants })
        : await createPostApi(workspaceId, {
            title,
            internalNotes: "",
            approvalRequired: true,
            scheduledAt: null,
            timezone: activeWorkspace?.timezone ?? "UTC",
            variants,
          });
      setEditingPostId(saved.id);
      toast.success(`Draft "${saved.title}" saved.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      return saved;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to save draft.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleRequestApproval = async () => {
    if (!workspaceId) return;
    const saved = await handleSaveDraft();
    if (!saved) return;
    try {
      const updated = await submitPostApprovalApi(workspaceId, saved.id);
      toast.success(`"${updated.title}" submitted for approval.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to submit for approval.");
    }
  };

  const handleApprove = async (postId: string) => {
    if (!workspaceId) return;
    try {
      const updated = await approvePostApi(workspaceId, postId);
      toast.success(`"${updated.title}" approved.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to approve post.");
    }
  };

  const handleReject = async (postId: string) => {
    if (!workspaceId) return;
    try {
      const updated = await rejectPostApi(workspaceId, postId, "Returned to draft for edits.");
      toast.info(`"${updated.title}" returned to draft.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to return post.");
    }
  };

  const handleSchedulePost = async (postId: string) => {
    if (!workspaceId) return;
    try {
      const iso = new Date(scheduleDatetime).toISOString();
      const res = await schedulePostApi(workspaceId, postId, iso);
      toast.success(`"${res.post.title}" scheduled (${res.jobs[0]?.queueMode ?? "queued"}).`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to schedule post.");
    }
  };

  const handlePublishNow = async (postId: string) => {
    if (!workspaceId) return;
    try {
      const res = await publishPostNowApi(workspaceId, postId);
      toast.info(`Publish attempt finished with status: ${res.post.status}`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Publish failed.");
    }
  };

  const handleCancelSchedule = async (postId: string) => {
    if (!workspaceId) return;
    try {
      const updated = await cancelPostScheduleApi(workspaceId, postId);
      toast.info(`Schedule cancelled for "${updated.title}".`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to cancel schedule.");
    }
  };

  const confirmDeletePost = async () => {
    if (!workspaceId || !postToDelete) return;
    try {
      await deletePostApi(workspaceId, postToDelete.id);
      if (editingPostId === postToDelete.id) resetComposer();
      toast.success(`Deleted "${postToDelete.title}".`);
      setPostToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete post.");
    }
  };

  const activeRule = PLATFORM_CAPABILITY_RULES[activePreviewPlatform];
  const activeCaption = variantOverrides[activePreviewPlatform] ?? baseCaption;
  const activeMediaIds = variantMediaMap[activePreviewPlatform] ?? [];
  const activeMediaMimes = activeMediaIds.map((id) => mediaById.get(id)?.mimeType ?? "image/png");
  const validationErrors = validateVariantAgainstPlatformRules({
    provider: activePreviewPlatform,
    caption: activeCaption,
    mediaMimeTypes: activeMediaMimes,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create Post</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Craft multi-platform variants, attach media assets, and submit for approval.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={resetComposer}>
            <Plus />
            <span>New Post</span>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to="/ai-studio">
              <Sparkles className="text-primary" />
              <span>Draft with AI Studio</span>
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-5 p-6">
            <div className="space-y-1.5">
              <Label htmlFor="post-title">Post Title</Label>
              <Input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Target Platforms</Label>
              <div className="flex flex-wrap gap-2">
                {COMPOSER_PLATFORMS.map((provider) => {
                  const rule = PLATFORM_CAPABILITY_RULES[provider];
                  const selected = selectedPlatforms.includes(provider);
                  return (
                    <Button
                      key={provider}
                      type="button"
                      size="sm"
                      variant={selected ? "default" : "outline"}
                      onClick={() => togglePlatform(provider)}
                      aria-pressed={selected}
                    >
                      {rule.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="base-caption">Base Caption</Label>
              <Textarea
                id="base-caption"
                rows={4}
                value={baseCaption}
                onChange={(e) => setBaseCaption(e.target.value)}
                placeholder="Write your core message here. Customize per-platform variants on the right..."
              />
            </div>

            {canEdit ? (
              <>
                <Separator />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setMediaPickerOpen(true)}
                  >
                    <ImagePlus />
                    <span>
                      Pick Media ({activeMediaIds.length} on {activeRule.label})
                    </span>
                  </Button>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleSaveDraft()}
                    >
                      <Save />
                      <span>
                        {saving ? "Saving..." : editingPostId ? "Update Draft" : "Save Draft"}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleRequestApproval()}
                    >
                      <Send />
                      <span>Request Approval</span>
                    </Button>
                  </div>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Platform Variant & Validation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {selectedPlatforms.map((id) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={activePreviewPlatform === id ? "secondary" : "ghost"}
                  onClick={() => setActivePreviewPlatform(id)}
                  className="h-7 px-2.5 text-xs"
                >
                  {PLATFORM_CAPABILITY_RULES[id].label}
                </Button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <Label>{activeRule.label} Caption</Label>
                <span
                  className={
                    activeCaption.length > activeRule.maxCaptionLength
                      ? "font-semibold text-destructive"
                      : "text-muted-foreground"
                  }
                >
                  {activeCaption.length} / {activeRule.maxCaptionLength}
                </span>
              </div>
              <Textarea
                rows={5}
                aria-label={`${activeRule.label} variant caption`}
                value={activeCaption}
                onChange={(e) =>
                  setVariantOverrides((prev) => ({
                    ...prev,
                    [activePreviewPlatform]: e.target.value,
                  }))
                }
              />
            </div>

            {validationErrors.length > 0 ? (
              <div className="space-y-1 rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                {validationErrors.map((err) => (
                  <div key={err} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeRule.label} variant passes capability checks.</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Posts & Approval Queue</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {(postsQuery.data ?? []).map((post) => (
            <div
              key={post.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{post.title}</span>
                  <Badge
                    variant={
                      post.status === "approved"
                        ? "success"
                        : post.status === "awaiting_approval"
                          ? "accent"
                          : "secondary"
                    }
                  >
                    {post.status}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Platforms: {post.variants.map((v) => v.provider).join(", ")}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => loadPostIntoEditor(post)}
                >
                  Edit
                </Button>
                {canApprove && post.status === "awaiting_approval" ? (
                  <>
                    <Button type="button" size="sm" onClick={() => void handleApprove(post.id)}>
                      <ShieldCheck />
                      <span>Approve</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleReject(post.id)}
                    >
                      Return
                    </Button>
                  </>
                ) : null}
                {canEdit && post.status === "approved" ? (
                  <>
                    <Input
                      type="datetime-local"
                      aria-label={`Schedule time for ${post.title}`}
                      value={scheduleDatetime}
                      onChange={(e) => setScheduleDatetime(e.target.value)}
                      className="h-8 w-auto text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleSchedulePost(post.id)}
                    >
                      Schedule
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handlePublishNow(post.id)}
                    >
                      Publish Now
                    </Button>
                  </>
                ) : null}
                {canEdit && post.status === "scheduled" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCancelSchedule(post.id)}
                  >
                    Cancel Schedule
                  </Button>
                ) : null}
                {canEdit ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setPostToDelete(post)}
                    aria-label={`Delete ${post.title}`}
                    className="h-8 w-8 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
          {(postsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No saved drafts or posts in this workspace yet.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Publishing Queue & Job History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {(publishJobsQuery.data ?? []).map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2.5"
            >
              <div>
                <span className="font-semibold uppercase">{job.provider}</span>
                <span className="ml-2 text-muted-foreground">
                  Mode: {job.queueMode} · Attempts: {job.attempts}/{job.maxAttempts}
                </span>
                {job.lastError ? (
                  <div className="mt-1 text-destructive">{job.lastError}</div>
                ) : null}
              </div>
              <Badge
                variant={
                  job.status === "completed"
                    ? "success"
                    : job.status === "queued" || job.status === "processing"
                      ? "accent"
                      : "destructive"
                }
              >
                {job.status}
              </Badge>
            </div>
          ))}
          {(publishJobsQuery.data ?? []).length === 0 ? (
            <p className="text-muted-foreground">No publishing jobs queued or executed yet.</p>
          ) : null}
        </CardContent>
      </Card>

      <Dialog open={mediaPickerOpen} onOpenChange={setMediaPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Attach Media to {activeRule.label}</DialogTitle>
            <DialogDescription>
              Select uploaded or AI-generated assets from your workspace Media Library.
            </DialogDescription>
          </DialogHeader>
          {(mediaQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No media assets found. Upload files in{" "}
              <Link to="/media" className="text-primary underline">
                Media Library
              </Link>{" "}
              first.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {(mediaQuery.data ?? []).map((asset) => {
                const attached = activeMediaIds.includes(asset.id);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() =>
                      setVariantMediaMap((prev) => {
                        const current = prev[activePreviewPlatform] ?? [];
                        const next = attached
                          ? current.filter((id) => id !== asset.id)
                          : [...current, asset.id];
                        return { ...prev, [activePreviewPlatform]: next };
                      })
                    }
                    className={`flex w-full items-center justify-between rounded-lg border p-3 text-left text-xs transition ${
                      attached ? "border-primary bg-accent" : "hover:bg-muted/50"
                    }`}
                  >
                    <div>
                      <div className="font-medium">{asset.name}</div>
                      <div className="text-muted-foreground">{asset.mimeType}</div>
                    </div>
                    <Badge variant={attached ? "accent" : "secondary"}>
                      {attached ? "Attached" : "Select"}
                    </Badge>
                  </button>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(postToDelete)}
        onOpenChange={(open) => (!open ? setPostToDelete(null) : undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Post?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{postToDelete?.title ?? ""}&rdquo;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPostToDelete(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmDeletePost()}>
              Delete Post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
