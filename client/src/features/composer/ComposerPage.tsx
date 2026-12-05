import {
  PLATFORM_CAPABILITY_RULES,
  validateVariantAgainstPlatformRules,
  type PostSummary,
  type SocialProvider,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Copy,
  Hash,
  ImagePlus,
  Link2,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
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
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import { Progress } from "../../components/ui/progress";
import { Separator } from "../../components/ui/separator";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Textarea } from "../../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import {
  ApiClientError,
  approvePostApi,
  cancelPostScheduleApi,
  createPostApi,
  deletePostApi,
  fetchAiStatus,
  fetchPublishJobs,
  fetchWorkspaceMedia,
  fetchWorkspacePosts,
  fetchWorkspaceSocialAccounts,
  generateAiTextApi,
  publishPostNowApi,
  rejectPostApi,
  schedulePostApi,
  submitPostApprovalApi,
  updatePostApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";
import { AiAssistantSheet } from "./AiAssistantSheet";
import { MediaPickerDialog } from "./MediaPickerDialog";
import { ScheduleDialog } from "./ScheduleDialog";
import type { ComposerHandoffState } from "./types";

const COMPOSER_PLATFORMS: SocialProvider[] = [
  "instagram",
  "facebook_page",
  "linkedin",
  "x",
  "youtube",
  "tiktok",
];

function normalizeHashtag(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  return cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
}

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

  const handoff = (location.state as ComposerHandoffState | null) ?? null;

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostStatus, setEditingPostStatus] = useState<string>("new");
  const [title, setTitle] = useState(handoff?.initialTitle ?? "");
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialProvider[]>(
    handoff?.initialPlatforms && handoff.initialPlatforms.length > 0
      ? handoff.initialPlatforms
      : ["linkedin", "instagram"],
  );
  const [selectedAccountIds, setSelectedAccountIds] = useState<Record<string, string>>({});
  const [activePreviewPlatform, setActivePreviewPlatform] = useState<SocialProvider>(
    handoff?.initialPlatforms?.[0] ?? "linkedin",
  );
  const [initialPendingPrompt] = useState<string>(() => {
    if (handoff?.initialCaption || typeof window === "undefined") return "";
    try {
      const saved = window.sessionStorage.getItem("socialmax-pending-prompt") ?? "";
      if (saved) window.sessionStorage.removeItem("socialmax-pending-prompt");
      return saved;
    } catch {
      return "";
    }
  });
  const [baseCaption, setBaseCaption] = useState(handoff?.initialCaption ?? initialPendingPrompt);
  const [hashtags, setHashtags] = useState<string[]>(handoff?.initialHashtags ?? []);
  const [hashtagInput, setHashtagInput] = useState("");
  const [ctaText, setCtaText] = useState(handoff?.initialCta ?? "");
  const [variantOverrides, setVariantOverrides] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const pv of handoff?.platformVariants ?? []) {
      map[pv.platform] = pv.caption;
    }
    return map;
  });
  const [variantHashtagsMap, setVariantHashtagsMap] = useState<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const pv of handoff?.platformVariants ?? []) {
      if (pv.hashtags && pv.hashtags.length > 0) map[pv.platform] = pv.hashtags;
    }
    return map;
  });
  const [variantMediaMap, setVariantMediaMap] = useState<Record<string, string[]>>(() => {
    if (!handoff?.initialMediaIds || handoff.initialMediaIds.length === 0) return {};
    const initial: Record<string, string[]> = {};
    for (const p of handoff.initialPlatforms ?? ["linkedin", "instagram"]) {
      initial[p] = [...handoff.initialMediaIds];
    }
    return initial;
  });

  const [isDirty, setIsDirty] = useState(
    Boolean(handoff?.initialCaption || handoff?.initialMediaIds || initialPendingPrompt),
  );
  const [aiSheetOpen, setAiSheetOpen] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<PostSummary | null>(null);
  const [saving, setSaving] = useState(false);
  const [generatingVariants, setGeneratingVariants] = useState(false);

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

  const socialAccountsQuery = useQuery({
    queryKey: ["social-accounts", workspaceId],
    queryFn: () => fetchWorkspaceSocialAccounts(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const aiStatusQuery = useQuery({
    queryKey: ["ai-status", workspaceId],
    queryFn: () => fetchAiStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  // Unsaved changes guard
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const loadPostIntoEditor = (post: PostSummary) => {
    setEditingPostId(post.id);
    setEditingPostStatus(post.status);
    setTitle(post.title);
    const providers = post.variants.map((v) => v.provider);
    setSelectedPlatforms(providers.length > 0 ? providers : ["linkedin"]);
    setActivePreviewPlatform(providers[0] ?? "linkedin");
    setBaseCaption(post.variants[0]?.caption ?? "");
    setHashtags(post.variants[0]?.hashtags ?? []);
    const overrides: Record<string, string> = {};
    const hMap: Record<string, string[]> = {};
    const mediaMap: Record<string, string[]> = {};
    const accMap: Record<string, string> = {};
    for (const v of post.variants) {
      overrides[v.provider] = v.caption;
      hMap[v.provider] = v.hashtags;
      mediaMap[v.provider] = v.mediaAssetIds;
      if (v.socialAccountId) accMap[v.provider] = v.socialAccountId;
    }
    setVariantOverrides(overrides);
    setVariantHashtagsMap(hMap);
    setVariantMediaMap(mediaMap);
    setSelectedAccountIds(accMap);
    setIsDirty(false);
    toast.info(`Loaded "${post.title}" (${post.status}).`);
  };

  // Load post when handed off by ID (e.g., from Calendar, Dashboard, or Automations)
  useEffect(() => {
    if (!handoff?.loadPostId || !postsQuery.data) return;
    const target = postsQuery.data.find((p) => p.id === handoff.loadPostId);
    if (target && editingPostId !== target.id) {
      loadPostIntoEditor(target);
    }
  }, [handoff?.loadPostId, postsQuery.data, editingPostId]);

  const mediaById = useMemo(
    () => new Map((mediaQuery.data ?? []).map((m) => [m.id, m])),
    [mediaQuery.data],
  );
  const connectedAccounts = socialAccountsQuery.data?.accounts ?? [];
  const anyAiConfigured = Boolean(
    aiStatusQuery.data?.geminiConfigured || aiStatusQuery.data?.openaiConfigured,
  );

  const togglePlatform = (id: SocialProvider) => {
    setIsDirty(true);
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
    setEditingPostStatus("new");
    setTitle("");
    setSelectedPlatforms(["linkedin", "instagram"]);
    setActivePreviewPlatform("linkedin");
    setBaseCaption("");
    setHashtags([]);
    setCtaText("");
    setVariantOverrides({});
    setVariantHashtagsMap({});
    setVariantMediaMap({});
    setSelectedAccountIds({});
    setIsDirty(false);
  };

  const buildComposedCaption = (rawCaption: string) => {
    const trimmed = rawCaption.trim();
    const trimmedCta = ctaText.trim();
    if (!trimmedCta) return trimmed;
    if (trimmed.includes(trimmedCta)) return trimmed;
    return trimmed ? `${trimmed}\n\n${trimmedCta}` : trimmedCta;
  };

  const buildVariantsPayload = () =>
    selectedPlatforms.map((provider) => ({
      provider,
      socialAccountId: selectedAccountIds[provider] ?? null,
      caption: buildComposedCaption(variantOverrides[provider] ?? baseCaption),
      hashtags: variantHashtagsMap[provider] ?? hashtags,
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
      const effectiveTitle =
        title.trim() || baseCaption.trim().slice(0, 60) || "Untitled Social Post";
      const variants = buildVariantsPayload();
      const saved = editingPostId
        ? await updatePostApi(workspaceId, editingPostId, { title: effectiveTitle, variants })
        : await createPostApi(workspaceId, {
            title: effectiveTitle,
            internalNotes: "",
            approvalRequired: true,
            scheduledAt: null,
            timezone: activeWorkspace?.timezone ?? "UTC",
            variants,
          });
      setEditingPostId(saved.id);
      setEditingPostStatus(saved.status);
      setTitle(saved.title);
      setIsDirty(false);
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
      setEditingPostStatus(updated.status);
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
      if (editingPostId === updated.id) setEditingPostStatus(updated.status);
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
      if (editingPostId === updated.id) setEditingPostStatus(updated.status);
      toast.info(`"${updated.title}" returned to draft.`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to return post.");
    }
  };

  const handleScheduleConfirmed = async (scheduledIso: string) => {
    if (!workspaceId) return;
    let postId = editingPostId;
    if (!postId || isDirty) {
      const saved = await handleSaveDraft();
      if (!saved) return;
      postId = saved.id;
    }
    try {
      const res = await schedulePostApi(workspaceId, postId, scheduledIso);
      setEditingPostStatus(res.post.status);
      toast.success(`"${res.post.title}" scheduled (${res.jobs[0]?.queueMode ?? "queued"}).`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-posts", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["publish-jobs", workspaceId] });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Scheduling requires the post to be approved first.",
      );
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
      if (editingPostId === updated.id) setEditingPostStatus(updated.status);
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

  const handleGeneratePlatformVariants = async (targetPlatforms: SocialProvider[]) => {
    if (!workspaceId || targetPlatforms.length === 0) return;
    const topic = baseCaption.trim() || title.trim();
    if (topic.length < 3) {
      toast.error("Enter a base caption or post title first so AI can tailor variants.");
      return;
    }
    setGeneratingVariants(true);
    try {
      const job = await generateAiTextApi(workspaceId, {
        taskType: "caption_hashtags",
        topic,
        platforms: targetPlatforms,
        tone: "Platform-native",
        language: "English",
        audience: "Target platform audience",
        length: "medium",
        referenceText: baseCaption,
      });
      if (job.result) {
        const nextOverrides = { ...variantOverrides };
        const nextHashtags = { ...variantHashtagsMap };
        for (const pv of job.result.platformVariants) {
          nextOverrides[pv.platform] = pv.caption;
          if (pv.hashtags.length > 0) nextHashtags[pv.platform] = pv.hashtags;
        }
        if (targetPlatforms.length === 1 && !nextOverrides[targetPlatforms[0]!]) {
          nextOverrides[targetPlatforms[0]!] = job.result.caption;
          if (job.result.hashtags.length > 0) {
            nextHashtags[targetPlatforms[0]!] = job.result.hashtags;
          }
        }
        setVariantOverrides(nextOverrides);
        setVariantHashtagsMap(nextHashtags);
        setIsDirty(true);
        toast.success(
          targetPlatforms.length === 1
            ? `Regenerated ${PLATFORM_CAPABILITY_RULES[targetPlatforms[0]!].label} variant.`
            : "Generated tailored variants for all selected platforms.",
        );
      }
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to generate variants.");
    } finally {
      setGeneratingVariants(false);
    }
  };

  const handleAddHashtag = () => {
    const tag = normalizeHashtag(hashtagInput);
    if (!tag) return;
    if (!hashtags.includes(tag)) {
      setHashtags((prev) => [...prev, tag]);
      setIsDirty(true);
    }
    setHashtagInput("");
  };

  const activeRule = PLATFORM_CAPABILITY_RULES[activePreviewPlatform];
  const activeCaptionRaw = variantOverrides[activePreviewPlatform] ?? baseCaption;
  const activeHashtags = variantHashtagsMap[activePreviewPlatform] ?? hashtags;
  const activeFullPreview = buildComposedCaption(activeCaptionRaw);
  const activeMediaIds = variantMediaMap[activePreviewPlatform] ?? [];
  const activeMediaMimes = activeMediaIds.map((id) => mediaById.get(id)?.mimeType ?? "image/png");
  const validationErrors = validateVariantAgainstPlatformRules({
    provider: activePreviewPlatform,
    caption: `${activeFullPreview}${activeHashtags.length > 0 ? `\n${activeHashtags.join(" ")}` : ""}`,
    mediaMimeTypes: activeMediaMimes,
  });

  const allValidationWarnings = selectedPlatforms.flatMap((p) => {
    const cap = buildComposedCaption(variantOverrides[p] ?? baseCaption);
    const h = variantHashtagsMap[p] ?? hashtags;
    const mimes = (variantMediaMap[p] ?? []).map(
      (id) => mediaById.get(id)?.mimeType ?? "image/png",
    );
    return validateVariantAgainstPlatformRules({
      provider: p,
      caption: `${cap}${h.length > 0 ? `\n${h.join(" ")}` : ""}`,
      mediaMimeTypes: mimes,
    });
  });

  const hasPublishCapableAccount = selectedPlatforms.some((p) =>
    connectedAccounts.some(
      (acc) =>
        acc.provider === p &&
        (acc.capabilities.textPublishing ||
          acc.capabilities.imagePublishing ||
          acc.capabilities.videoPublishing),
    ),
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Create & Plan"
        title="Create Post"
        description="Write, refine with AI, attach media, preview per platform, and schedule in one place."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={editingPostStatus === "approved" ? "success" : "secondary"}>
              {editingPostStatus === "new" ? "New Draft" : editingPostStatus}
            </Badge>
            {isDirty ? (
              <Badge variant="warning">Unsaved changes</Badge>
            ) : editingPostId ? (
              <Badge variant="success">Saved</Badge>
            ) : null}
          </div>
        }
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={resetComposer}>
              <Plus />
              <span>New Post</span>
            </Button>
            {canEdit ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setAiSheetOpen(true)}
              >
                <Sparkles className="text-primary" />
                <span>AI Assistant</span>
              </Button>
            ) : null}
          </>
        }
      />

      {/* Main Unified Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Post Setup & Content Editor */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* A. Post Setup */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>1. Post Setup</CardTitle>
              <CardDescription>Choose target platforms and connected channels.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="post-title">Post Title (optional)</Label>
                <Input
                  id="post-title"
                  placeholder="Auto-generated from caption if left blank"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setIsDirty(true);
                  }}
                />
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

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Connected Accounts</Label>
                  <Link to="/accounts" className="text-xs text-primary hover:underline">
                    Manage accounts
                  </Link>
                </div>
                {connectedAccounts.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    <span>
                      No live social accounts connected yet. You can still draft and preview.
                    </span>
                    <Button asChild variant="outline" size="sm" className="h-7 text-xs">
                      <Link to="/accounts">
                        <Link2 className="h-3 w-3" /> Connect
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {connectedAccounts.map((acc) => {
                      const assigned = selectedAccountIds[acc.provider] === acc.id;
                      return (
                        <Button
                          key={acc.id}
                          type="button"
                          size="sm"
                          variant={assigned ? "secondary" : "outline"}
                          onClick={() => {
                            setSelectedAccountIds((prev) => ({
                              ...prev,
                              [acc.provider]: assigned ? "" : acc.id,
                            }));
                            setIsDirty(true);
                          }}
                          className="h-7 text-xs"
                        >
                          {acc.displayName} ({PLATFORM_CAPABILITY_RULES[acc.provider].label})
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* B. Content Editor */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle>2. Content Editor</CardTitle>
                <CardDescription>Write your core post, hashtags, CTA, and media.</CardDescription>
              </div>
              {canEdit ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setAiSheetOpen(true)}
                >
                  <Sparkles className="text-primary" />
                  <span>AI Assistant</span>
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="base-caption">Main Caption</Label>
                <Textarea
                  id="base-caption"
                  rows={5}
                  value={baseCaption}
                  onChange={(e) => {
                    setBaseCaption(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Write your core message, or click AI Assistant to generate captions, variations, and hashtags..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="composer-hashtag-input">Hashtags</Label>
                  <div className="flex gap-2">
                    <Input
                      id="composer-hashtag-input"
                      value={hashtagInput}
                      onChange={(e) => setHashtagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddHashtag();
                        }
                      }}
                      placeholder="#SocialMax"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={handleAddHashtag}>
                      <Hash className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </Button>
                  </div>
                  {hashtags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {hashtags.map((tag) => (
                        <Badge key={tag} variant="accent" className="gap-1">
                          <span>{tag}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${tag}`}
                            onClick={() => {
                              setHashtags((prev) => prev.filter((t) => t !== tag));
                              setIsDirty(true);
                            }}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="composer-cta">Call to Action (optional)</Label>
                  <Input
                    id="composer-cta"
                    value={ctaText}
                    onChange={(e) => {
                      setCtaText(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="e.g. Learn more at our blog"
                  />
                </div>
              </div>

              <Separator />

              {/* Media Attachment Section */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>
                    Media Attachments ({activeMediaIds.length} on {activeRule.label})
                  </Label>
                  {canEdit ? (
                    <div className="flex flex-wrap gap-2">
                      {activeMediaIds.length > 0 && selectedPlatforms.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setVariantMediaMap((prev) => {
                              const next = { ...prev };
                              for (const platform of selectedPlatforms) {
                                next[platform] = [...activeMediaIds];
                              }
                              return next;
                            });
                            setIsDirty(true);
                            toast.info("Applied attached media to all selected platforms.");
                          }}
                        >
                          Apply Media to All
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setMediaPickerOpen(true)}
                      >
                        <ImagePlus />
                        <span>Attach / Upload / AI Image</span>
                      </Button>
                    </div>
                  ) : null}
                </div>
                {activeMediaIds.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {activeMediaIds.map((id) => {
                      const asset = mediaById.get(id);
                      return (
                        <Badge key={id} variant="secondary" className="gap-1.5 py-1">
                          <span className="max-w-[180px] truncate">{asset?.name ?? id}</span>
                          {canEdit ? (
                            <button
                              type="button"
                              aria-label={`Remove media ${asset?.name ?? id}`}
                              onClick={() => {
                                setVariantMediaMap((prev) => ({
                                  ...prev,
                                  [activePreviewPlatform]: (
                                    prev[activePreviewPlatform] ?? []
                                  ).filter((m) => m !== id),
                                }));
                                setIsDirty(true);
                              }}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          ) : null}
                        </Badge>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No media attached to {activeRule.label}.{" "}
                    {!activeRule.supportsTextOnly ? activeRule.notes : ""}
                  </p>
                )}
              </div>

              {canEdit ? (
                <>
                  <Separator />
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                        <span>Submit for Approval</span>
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setScheduleDialogOpen(true)}
                      >
                        <CalendarClock />
                        <span>Schedule</span>
                      </Button>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={
                                !editingPostId ||
                                editingPostStatus !== "approved" ||
                                !hasPublishCapableAccount
                              }
                              onClick={() =>
                                editingPostId ? void handlePublishNow(editingPostId) : undefined
                              }
                            >
                              Publish Now
                            </Button>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          {!hasPublishCapableAccount
                            ? "Live publishing requires a connected, app-approved social account."
                            : editingPostStatus !== "approved"
                              ? "Approve the post before publishing."
                              : "Execute immediate publish"}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Right: Platform-Specific Variants & Live Preview */}
        <div className="min-w-0 space-y-6 lg:sticky lg:top-20 lg:col-span-5 lg:self-start">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>3. Platform Variants &amp; Preview</CardTitle>
                {canEdit && selectedPlatforms.length > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={generatingVariants || !anyAiConfigured}
                    onClick={() => void handleGeneratePlatformVariants(selectedPlatforms)}
                    className="h-7 px-2.5 text-xs"
                  >
                    <Sparkles className="h-3 w-3 text-primary" />
                    <span>{generatingVariants ? "Generating..." : "Generate All"}</span>
                  </Button>
                ) : null}
              </div>
              <CardDescription>
                Tailor copy per channel and verify platform limits before scheduling.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedPlatforms.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Select at least one target platform in Post Setup.
                </p>
              ) : (
                <>
                  <Tabs
                    value={activePreviewPlatform}
                    onValueChange={(v) => setActivePreviewPlatform(v as SocialProvider)}
                  >
                    <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
                      {selectedPlatforms.map((id) => (
                        <TabsTrigger key={id} value={id} className="text-xs">
                          {PLATFORM_CAPABILITY_RULES[id].label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <Label>{activeRule.label} Variant Caption</Label>
                      <span
                        className={
                          activeFullPreview.length > activeRule.maxCaptionLength
                            ? "font-semibold text-destructive"
                            : "text-muted-foreground"
                        }
                      >
                        {activeFullPreview.length} / {activeRule.maxCaptionLength}
                      </span>
                    </div>
                    <Progress
                      value={Math.min(
                        100,
                        Math.round((activeFullPreview.length / activeRule.maxCaptionLength) * 100),
                      )}
                      className="h-1.5"
                    />
                    <Textarea
                      rows={5}
                      aria-label={`${activeRule.label} variant caption`}
                      value={activeCaptionRaw}
                      onChange={(e) => {
                        setVariantOverrides((prev) => ({
                          ...prev,
                          [activePreviewPlatform]: e.target.value,
                        }));
                        setIsDirty(true);
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {canEdit ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={generatingVariants || !anyAiConfigured}
                        onClick={() => void handleGeneratePlatformVariants([activePreviewPlatform])}
                        className="h-7 text-xs"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Regenerate {activeRule.label}</span>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const next: Record<string, string> = {};
                        for (const p of selectedPlatforms) next[p] = baseCaption;
                        setVariantOverrides(next);
                        setIsDirty(true);
                        toast.info("Applied main caption to all selected platforms.");
                      }}
                      className="h-7 text-xs"
                    >
                      Apply Base to All
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const text = `${activeFullPreview}${activeHashtags.length > 0 ? `\n\n${activeHashtags.join(" ")}` : ""}`;
                        void navigator.clipboard?.writeText(text).catch(() => undefined);
                        toast.success(`Copied ${activeRule.label} variant.`);
                      }}
                      className="h-7 text-xs"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </Button>
                  </div>

                  {/* Live Preview Card */}
                  <div className="rounded-lg border bg-muted/30 p-3.5 text-xs">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <span>{activeRule.label} Preview</span>
                      <span>{activeMediaIds.length} media</span>
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">
                      {activeFullPreview || "Your caption preview will appear here..."}
                    </p>
                    {activeHashtags.length > 0 ? (
                      <p className="mt-2 font-medium text-primary">{activeHashtags.join(" ")}</p>
                    ) : null}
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
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Saved Posts & Approval Queue */}
      <Card>
        <CardHeader>
          <CardTitle>Workspace Posts &amp; Approval Queue</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {postsQuery.isLoading ? (
            <Skeleton className="h-16 w-full" />
          ) : (postsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No saved drafts or posts in this workspace yet.
            </p>
          ) : (
            (postsQuery.data ?? []).map((post) => (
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
                    {post.scheduledAt
                      ? ` · Scheduled: ${new Date(post.scheduledAt).toLocaleString()}`
                      : ""}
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
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        loadPostIntoEditor(post);
                        setScheduleDialogOpen(true);
                      }}
                    >
                      <CalendarClock />
                      <span>Schedule</span>
                    </Button>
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
            ))
          )}
        </CardContent>
      </Card>

      {/* Publishing Queue */}
      <Card>
        <CardHeader>
          <CardTitle>Publishing Queue &amp; Job History</CardTitle>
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

      {/* Contextual AI Assistant Sheet */}
      {workspaceId ? (
        <AiAssistantSheet
          open={aiSheetOpen}
          onOpenChange={setAiSheetOpen}
          workspaceId={workspaceId}
          brandVoice={activeWorkspace?.brandVoice}
          brandGuidelines={activeWorkspace?.brandGuidelines}
          selectedPlatforms={selectedPlatforms}
          currentCaption={baseCaption}
          aiStatus={aiStatusQuery.data}
          onReplaceCaption={(next) => {
            setBaseCaption(next);
            setIsDirty(true);
          }}
          onAppendCaption={(addition) => {
            setBaseCaption((prev) => (prev.trim() ? `${prev.trim()}\n\n${addition}` : addition));
            setIsDirty(true);
          }}
          onAddHashtags={(tags) => {
            const normalized = tags.map(normalizeHashtag).filter(Boolean);
            setHashtags((prev) => Array.from(new Set([...prev, ...normalized])));
            setIsDirty(true);
          }}
          onApplyCta={(cta) => {
            setCtaText(cta);
            setIsDirty(true);
          }}
          onApplyPlatformVariants={(variants) => {
            const nextOverrides = { ...variantOverrides };
            const nextHashtags = { ...variantHashtagsMap };
            for (const v of variants) {
              nextOverrides[v.platform] = v.caption;
              if (v.hashtags.length > 0) nextHashtags[v.platform] = v.hashtags;
            }
            setVariantOverrides(nextOverrides);
            setVariantHashtagsMap(nextHashtags);
            setIsDirty(true);
          }}
        />
      ) : null}

      {/* Integrated Media Picker / Upload / AI Image Dialog */}
      {workspaceId ? (
        <MediaPickerDialog
          open={mediaPickerOpen}
          onOpenChange={setMediaPickerOpen}
          workspaceId={workspaceId}
          activePlatform={activePreviewPlatform}
          mediaAssets={mediaQuery.data ?? []}
          attachedIds={activeMediaIds}
          aiStatus={aiStatusQuery.data}
          onToggleAsset={(assetId) => {
            setVariantMediaMap((prev) => {
              const current = prev[activePreviewPlatform] ?? [];
              const next = current.includes(assetId)
                ? current.filter((id) => id !== assetId)
                : [...current, assetId];
              return { ...prev, [activePreviewPlatform]: next };
            });
            setIsDirty(true);
          }}
          onAttachAsset={(assetId) => {
            const asset = mediaById.get(assetId);
            const category = asset?.mimeType.startsWith("video/") ? "video" : "image";
            setVariantMediaMap((prev) => {
              const next = { ...prev };
              for (const platform of selectedPlatforms) {
                const allowed = PLATFORM_CAPABILITY_RULES[platform].allowedMediaCategories;
                if (asset && !allowed.includes(category)) continue;
                const current = next[platform] ?? [];
                if (!current.includes(assetId)) {
                  next[platform] = [...current, assetId];
                }
              }
              return next;
            });
            setIsDirty(true);
          }}
        />
      ) : null}

      {/* Schedule Post Dialog */}
      <ScheduleDialog
        open={scheduleDialogOpen}
        onOpenChange={setScheduleDialogOpen}
        title={title.trim() || "Untitled Social Post"}
        timezone={activeWorkspace?.timezone ?? "UTC"}
        selectedPlatforms={selectedPlatforms}
        previewText={`${activeFullPreview}${activeHashtags.length > 0 ? `\n\n${activeHashtags.join(" ")}` : ""}`}
        validationWarnings={allValidationWarnings}
        onConfirmSchedule={handleScheduleConfirmed}
      />

      {/* Delete Post Confirmation */}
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
    </PageTransition>
  );
}
