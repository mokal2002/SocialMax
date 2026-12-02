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
import { ModalDialog } from "../../components/ui/ModalDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
    setStatusMessage(null);
    setErrorMessage(null);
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
    setStatusMessage(`Loaded "${post.title}" (${post.status})`);
    setErrorMessage(null);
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
      setErrorMessage("Select at least one target platform.");
      return null;
    }
    setErrorMessage(null);
    setStatusMessage(null);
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
      setStatusMessage(`Draft "${saved.title}" saved.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      return saved;
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to save draft.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleRequestApproval = async () => {
    if (!workspaceId) return;
    const saved = await handleSaveDraft();
    if (!saved) return;
    setErrorMessage(null);
    try {
      const updated = await submitPostApprovalApi(workspaceId, saved.id);
      setStatusMessage(`"${updated.title}" submitted for approval.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : "Failed to submit for approval.",
      );
    }
  };

  const handleApprove = async (postId: string) => {
    if (!workspaceId) return;
    setErrorMessage(null);
    try {
      const updated = await approvePostApi(workspaceId, postId);
      setStatusMessage(`"${updated.title}" approved.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to approve post.");
    }
  };

  const handleReject = async (postId: string) => {
    if (!workspaceId) return;
    setErrorMessage(null);
    try {
      const updated = await rejectPostApi(workspaceId, postId, "Returned to draft for edits.");
      setStatusMessage(`"${updated.title}" returned to draft.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to return post.");
    }
  };

  const handleSchedulePost = async (postId: string) => {
    if (!workspaceId) return;
    setErrorMessage(null);
    try {
      const iso = new Date(scheduleDatetime).toISOString();
      const res = await schedulePostApi(workspaceId, postId, iso);
      setStatusMessage(`"${res.post.title}" scheduled (${res.jobs[0]?.queueMode ?? "queued"}).`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to schedule post.");
    }
  };

  const handlePublishNow = async (postId: string) => {
    if (!workspaceId) return;
    setErrorMessage(null);
    try {
      const res = await publishPostNowApi(workspaceId, postId);
      setStatusMessage(`Publish attempt finished with status: ${res.post.status}`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Publish failed.");
    }
  };

  const handleCancelSchedule = async (postId: string) => {
    if (!workspaceId) return;
    setErrorMessage(null);
    try {
      const updated = await cancelPostScheduleApi(workspaceId, postId);
      setStatusMessage(`Schedule cancelled for "${updated.title}".`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to cancel schedule.");
    }
  };

  const confirmDeletePost = async () => {
    if (!workspaceId || !postToDelete) return;
    try {
      await deletePostApi(workspaceId, postToDelete.id);
      if (editingPostId === postToDelete.id) {
        resetComposer();
      }
      setPostToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : "Failed to delete post.");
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
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Create Post
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Craft multi-platform variants, attach Media Library assets, and submit for approval.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetComposer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Post
          </button>
          <Link
            to="/ai-studio"
            className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-medium text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Draft with AI Studio
          </Link>
        </div>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <label
              htmlFor="post-title"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Post Title
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Target Platforms
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {COMPOSER_PLATFORMS.map((provider) => {
                const rule = PLATFORM_CAPABILITY_RULES[provider];
                const selected = selectedPlatforms.includes(provider);
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => togglePlatform(provider)}
                    aria-pressed={selected}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {rule.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="base-caption"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Base Caption
            </label>
            <textarea
              id="base-caption"
              rows={4}
              value={baseCaption}
              onChange={(e) => setBaseCaption(e.target.value)}
              placeholder="Write your core message here. Customize per-platform variants on the right..."
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {canEdit ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setMediaPickerOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Pick Media ({activeMediaIds.length} attached to {activeRule.label})
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  {saving ? "Saving..." : editingPostId ? "Update Draft" : "Save Draft"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleRequestApproval()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Request Approval
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Platform Variant & Validation
          </div>

          <div className="flex flex-wrap gap-1.5">
            {selectedPlatforms.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePreviewPlatform(id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  activePreviewPlatform === id
                    ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                {PLATFORM_CAPABILITY_RULES[id].label}
              </button>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {activeRule.label} Caption
              </span>
              <span
                className={
                  activeCaption.length > activeRule.maxCaptionLength
                    ? "font-semibold text-rose-600"
                    : "text-slate-500"
                }
              >
                {activeCaption.length} / {activeRule.maxCaptionLength}
              </span>
            </div>
            <textarea
              rows={5}
              aria-label={`${activeRule.label} variant caption`}
              value={activeCaption}
              onChange={(e) =>
                setVariantOverrides((prev) => ({
                  ...prev,
                  [activePreviewPlatform]: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {validationErrors.length > 0 ? (
            <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              {validationErrors.map((err) => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{err}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{activeRule.label} variant passes capability checks.</span>
            </div>
          )}
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Workspace Posts & Approval Queue
        </h2>
        <div className="mt-4 space-y-2.5">
          {(postsQuery.data ?? []).map((post) => (
            <div
              key={post.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-sm dark:border-slate-800"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-900 dark:text-white">{post.title}</span>
                  <StatusBadge
                    tone={
                      post.status === "approved"
                        ? "success"
                        : post.status === "awaiting_approval"
                          ? "indigo"
                          : "neutral"
                    }
                  >
                    {post.status}
                  </StatusBadge>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Platforms: {post.variants.map((v) => v.provider).join(", ")}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadPostIntoEditor(post)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Edit
                </button>
                {canApprove && post.status === "awaiting_approval" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleApprove(post.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReject(post.id)}
                      className="rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                    >
                      Return
                    </button>
                  </>
                ) : null}
                {canEdit && post.status === "approved" ? (
                  <>
                    <input
                      type="datetime-local"
                      aria-label={`Schedule time for ${post.title}`}
                      value={scheduleDatetime}
                      onChange={(e) => setScheduleDatetime(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSchedulePost(post.id)}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                    >
                      Schedule
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePublishNow(post.id)}
                      className="rounded-lg border border-indigo-300 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:text-indigo-300"
                    >
                      Publish Now
                    </button>
                  </>
                ) : null}
                {canEdit && post.status === "scheduled" ? (
                  <button
                    type="button"
                    onClick={() => void handleCancelSchedule(post.id)}
                    className="rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                  >
                    Cancel Schedule
                  </button>
                ) : null}
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => setPostToDelete(post)}
                    aria-label={`Delete ${post.title}`}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {(postsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">
              No saved drafts or posts in this workspace yet.
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Publishing Queue & Job History
        </h2>
        <div className="mt-4 space-y-2 text-xs">
          {(publishJobsQuery.data ?? []).map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div>
                <span className="font-semibold uppercase text-slate-800 dark:text-slate-200">
                  {job.provider}
                </span>
                <span className="ml-2 text-slate-500">
                  Mode: {job.queueMode} • Attempts: {job.attempts}/{job.maxAttempts}
                </span>
                {job.lastError ? (
                  <div className="mt-1 text-rose-600 dark:text-rose-400">{job.lastError}</div>
                ) : null}
              </div>
              <StatusBadge
                tone={
                  job.status === "completed"
                    ? "success"
                    : job.status === "queued" || job.status === "processing"
                      ? "indigo"
                      : "danger"
                }
              >
                {job.status}
              </StatusBadge>
            </div>
          ))}
          {(publishJobsQuery.data ?? []).length === 0 ? (
            <p className="text-slate-500">No publishing jobs queued or executed yet.</p>
          ) : null}
        </div>
      </section>

      <ModalDialog
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        title={`Attach Media to ${activeRule.label}`}
        description="Select uploaded or AI-generated assets from your workspace Media Library."
      >
        <div className="space-y-3">
          {(mediaQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">
              No media assets found. Upload files in{" "}
              <Link to="/media" className="text-indigo-600 underline">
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
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs ${
                      attached
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{asset.name}</div>
                      <div className="text-slate-500">{asset.mimeType}</div>
                    </div>
                    <StatusBadge tone={attached ? "indigo" : "neutral"}>
                      {attached ? "Attached" : "Select"}
                    </StatusBadge>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </ModalDialog>

      <ModalDialog
        open={Boolean(postToDelete)}
        onClose={() => setPostToDelete(null)}
        title="Delete Post?"
        description={`Are you sure you want to delete "${postToDelete?.title ?? ""}"?`}
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setPostToDelete(null)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmDeletePost()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Delete Post
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
