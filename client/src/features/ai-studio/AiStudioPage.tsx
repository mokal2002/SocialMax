import type { AiTextTaskType, MediaAssetSummary, SocialProvider } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Film,
  History,
  ImageIcon,
  PenSquare,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Textarea } from "../../components/ui/textarea";
import {
  ApiClientError,
  fetchAiHistory,
  fetchAiStatus,
  generateAiImageApi,
  generateAiTextApi,
  generateAiVideoApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";

const TEXT_TASK_OPTIONS: Array<{ id: AiTextTaskType; label: string }> = [
  { id: "caption", label: "Caption" },
  { id: "hashtags", label: "Hashtags" },
  { id: "ideas", label: "Ideas" },
  { id: "repurpose", label: "Repurpose" },
  { id: "rewrite", label: "Rewrite" },
  { id: "shorten", label: "Shorten" },
  { id: "expand", label: "Expand" },
  { id: "translate", label: "Translate" },
];

type StudioMode = "text" | "image" | "video";

export function AiStudioPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canGenerate =
    activeWorkspace?.role === "owner" ||
    activeWorkspace?.role === "admin" ||
    activeWorkspace?.role === "editor";

  const [studioMode, setStudioMode] = useState<StudioMode>("text");
  const [taskType, setTaskType] = useState<AiTextTaskType>("caption");
  const [showDemo, setShowDemo] = useState(true);
  const [topic, setTopic] = useState("Launching our new scheduling workflow for creator teams");
  const [platform, setPlatform] = useState<SocialProvider>("linkedin");
  const [tone, setTone] = useState("Clear & Practical");
  const [language, setLanguage] = useState("English");
  const [length, setLength] = useState<"short" | "medium" | "long">("medium");
  const [referenceText, setReferenceText] = useState("");
  const [draftOutput, setDraftOutput] = useState(
    "We just streamlined how creator teams plan, review, and schedule multi-platform posts—without losing brand voice consistency. Draft once, tailor per channel, and keep human approval in the loop.",
  );
  const [hashtags, setHashtags] = useState<string[]>(["#SocialMedia", "#CreatorWorkflow"]);
  const [suggestedCta, setSuggestedCta] = useState("");
  const [platformVariants, setPlatformVariants] = useState<
    Array<{ platform: string; caption: string; hashtags: string[] }>
  >([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isLiveResult, setIsLiveResult] = useState(false);

  const [imagePrompt, setImagePrompt] = useState(
    "Minimalist modern creator studio desk with soft natural lighting, editorial photography",
  );
  const [imageAspectRatio, setImageAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:5">("1:1");
  const [imageStyle, setImageStyle] = useState("Modern editorial");
  const [generatedAsset, setGeneratedAsset] = useState<MediaAssetSummary | null>(null);

  const [videoPrompt, setVideoPrompt] = useState(
    "Smooth 6-second product reveal motion graphic with clean typography",
  );
  const [videoAspectRatio, setVideoAspectRatio] = useState<"16:9" | "9:16" | "1:1">("16:9");
  const [videoDuration, setVideoDuration] = useState(6);
  const [confirmBillable, setConfirmBillable] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const statusQuery = useQuery({
    queryKey: ["ai-status", workspaceId],
    queryFn: () => fetchAiStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const historyQuery = useQuery({
    queryKey: ["ai-history", workspaceId],
    queryFn: () => fetchAiHistory(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const handleGenerateText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setErrorMsg(null);
    setGenerating(true);
    try {
      const job = await generateAiTextApi(workspaceId, {
        taskType,
        topic,
        platforms: [platform],
        tone,
        language,
        audience: "General audience",
        length,
        referenceText,
      });
      if (job.result) {
        setDraftOutput(job.result.caption);
        setHashtags(job.result.hashtags);
        setSuggestedCta(job.result.suggestedCta ?? "");
        setPlatformVariants(job.result.platformVariants ?? []);
        setWarnings(job.result.warnings);
        setIsLiveResult(true);
        toast.success("AI draft generated.");
      }
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "AI generation failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setErrorMsg(null);
    setGenerating(true);
    try {
      const res = await generateAiImageApi(workspaceId, {
        prompt: imagePrompt,
        aspectRatio: imageAspectRatio,
        style: imageStyle,
        platform,
      });
      setGeneratedAsset(res.asset);
      toast.success("Image generated and saved to Media Library.");
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "AI image generation failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setErrorMsg(null);
    setGenerating(true);
    try {
      await generateAiVideoApi(workspaceId, {
        prompt: videoPrompt,
        aspectRatio: videoAspectRatio,
        durationSeconds: videoDuration,
        confirmBillable: true,
      });
      toast.success("Video generation job queued.");
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "AI video generation failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    const fullText = `${draftOutput}${hashtags.length > 0 ? `\n\n${hashtags.join(" ")}` : ""}`;
    await navigator.clipboard?.writeText(fullText).catch(() => undefined);
    setCopied(true);
    toast.success("Copied to clipboard.");
    setTimeout(() => setCopied(false), 1500);
  };

  const providerStatus = statusQuery.data;
  const anyProviderConfigured = Boolean(
    providerStatus?.geminiConfigured || providerStatus?.openaiConfigured,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">AI Studio</h1>
            <Badge variant={anyProviderConfigured ? "success" : "warning"}>
              {anyProviderConfigured
                ? `Provider: ${providerStatus?.defaultProvider}`
                : "Setup Required"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate editable copy, hashtags, and visuals aligned to your brand voice.
          </p>
        </div>

        <Tabs
          value={studioMode}
          onValueChange={(v) => {
            setStudioMode(v as StudioMode);
            setErrorMsg(null);
          }}
        >
          <TabsList>
            <TabsTrigger value="text" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Text Copy
            </TabsTrigger>
            <TabsTrigger value="image" className="gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" /> Image
            </TabsTrigger>
            <TabsTrigger value="video" className="gap-1.5">
              <Film className="h-3.5 w-3.5" /> Video
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {!anyProviderConfigured && studioMode !== "video" ? (
        <DemoBanner
          description="Add your Gemini or OpenAI API key in Workspace Settings to generate live AI outputs."
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((prev) => !prev)}
        />
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {studioMode === "text" ? (
        <>
          <div role="tablist" aria-label="AI Studio text tasks" className="flex flex-wrap gap-2">
            {TEXT_TASK_OPTIONS.map((tab) => (
              <Button
                key={tab.id}
                type="button"
                role="tab"
                size="sm"
                variant={taskType === tab.id ? "default" : "outline"}
                aria-selected={taskType === tab.id}
                onClick={() => setTaskType(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Brief & Parameters</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleGenerateText} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ai-topic">Topic or Brief</Label>
                    <Textarea
                      id="ai-topic"
                      rows={3}
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="ai-platform">Platform</Label>
                      <Select
                        value={platform}
                        onValueChange={(v) => setPlatform(v as SocialProvider)}
                      >
                        <SelectTrigger id="ai-platform">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="linkedin">LinkedIn</SelectItem>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="facebook_page">Facebook Pages</SelectItem>
                          <SelectItem value="youtube">YouTube</SelectItem>
                          <SelectItem value="x">X</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ai-tone">Tone</Label>
                      <Input id="ai-tone" value={tone} onChange={(e) => setTone(e.target.value)} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ai-length">Length</Label>
                      <Select
                        value={length}
                        onValueChange={(v) => setLength(v as "short" | "medium" | "long")}
                      >
                        <SelectTrigger id="ai-length">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="short">Short</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="long">Long</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ai-language">Language</Label>
                      <Input
                        id="ai-language"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ai-ref">Reference Context (optional)</Label>
                      <Input
                        id="ai-ref"
                        value={referenceText}
                        onChange={(e) => setReferenceText(e.target.value)}
                        placeholder="Notes, URL summary, or draft..."
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                    Brand Voice:{" "}
                    <strong className="text-foreground">
                      {activeWorkspace?.brandVoice || "Not configured yet (set in Settings)"}
                    </strong>
                  </div>

                  {canGenerate ? (
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={generating || !anyProviderConfigured}
                    >
                      <Sparkles />
                      <span>{generating ? "Generating..." : "Generate with AI"}</span>
                    </Button>
                  ) : null}
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                  <CardTitle>Editable Draft</CardTitle>
                </div>
                <Badge variant="accent">
                  {isLiveResult ? "AI-Generated" : showDemo ? "Demo Sample" : "Awaiting Provider"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLiveResult || showDemo ? (
                  <>
                    <Textarea
                      rows={6}
                      aria-label="Editable AI draft"
                      value={draftOutput}
                      onChange={(e) => setDraftOutput(e.target.value)}
                    />
                    {hashtags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {hashtags.map((tag) => (
                          <Badge key={tag} variant="accent">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                    {warnings.length > 0 ? (
                      <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                        {warnings.join(" · ")}
                      </div>
                    ) : null}
                    <div className="flex flex-wrap justify-between gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopy()}
                      >
                        <Copy />
                        <span>{copied ? "Copied!" : "Copy Draft"}</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          navigate("/composer", {
                            state: {
                              initialCaption: draftOutput,
                              initialHashtags: hashtags,
                              initialCta: suggestedCta,
                              initialPlatforms: [platform],
                              platformVariants,
                            },
                          })
                        }
                      >
                        <PenSquare />
                        <span>Send to Composer</span>
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Configure a Gemini or OpenAI key in{" "}
                    <Link to="/settings" className="text-primary underline">
                      Workspace Settings
                    </Link>{" "}
                    to generate live copy.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {studioMode === "image" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>AI Image Generation</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerateImage} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="img-prompt">Image Prompt</Label>
                  <Textarea
                    id="img-prompt"
                    rows={3}
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="img-aspect">Aspect Ratio</Label>
                    <Select
                      value={imageAspectRatio}
                      onValueChange={(v) =>
                        setImageAspectRatio(v as "1:1" | "16:9" | "9:16" | "4:5")
                      }
                    >
                      <SelectTrigger id="img-aspect">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1:1">1:1 (Square)</SelectItem>
                        <SelectItem value="4:5">4:5 (Portrait Feed)</SelectItem>
                        <SelectItem value="16:9">16:9 (Landscape)</SelectItem>
                        <SelectItem value="9:16">9:16 (Story / Reel)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="img-style">Visual Style</Label>
                    <Input
                      id="img-style"
                      value={imageStyle}
                      onChange={(e) => setImageStyle(e.target.value)}
                    />
                  </div>
                </div>

                {canGenerate ? (
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={generating || !anyProviderConfigured}
                  >
                    <ImageIcon />
                    <span>{generating ? "Generating Image..." : "Generate & Save to Media"}</span>
                  </Button>
                ) : null}
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generated Asset Output</CardTitle>
            </CardHeader>
            <CardContent>
              {generatedAsset ? (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Saved to Media Library</span>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3 text-xs">
                    <div className="font-semibold">{generatedAsset.name}</div>
                    <div className="mt-1 text-muted-foreground">
                      {generatedAsset.mimeType} · {generatedAsset.provider}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        navigate("/composer", {
                          state: {
                            initialMediaIds: [generatedAsset.id],
                            initialPlatforms: [platform],
                          },
                        })
                      }
                    >
                      <PenSquare />
                      <span>Use in Composer</span>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/media">Open Media Library</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Generated images are saved privately to your workspace Media Library.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {studioMode === "video" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Async AI Video Generation</CardTitle>
              <Badge variant={providerStatus?.videoProviderConfigured ? "success" : "warning"}>
                {providerStatus?.videoProviderConfigured ? "Configured" : "Setup Required"}
              </Badge>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerateVideo} className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Video jobs run asynchronously when an external video provider adapter is
                  configured.
                </p>

                <div className="space-y-1.5">
                  <Label htmlFor="vid-prompt">Video Prompt</Label>
                  <Textarea
                    id="vid-prompt"
                    rows={3}
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="vid-aspect">Aspect Ratio</Label>
                    <Select
                      value={videoAspectRatio}
                      onValueChange={(v) => setVideoAspectRatio(v as "16:9" | "9:16" | "1:1")}
                    >
                      <SelectTrigger id="vid-aspect">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="16:9">16:9</SelectItem>
                        <SelectItem value="9:16">9:16</SelectItem>
                        <SelectItem value="1:1">1:1</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="vid-duration">Duration (seconds)</Label>
                    <Input
                      id="vid-duration"
                      type="number"
                      min={4}
                      max={15}
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(Number(e.target.value))}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <input
                    type="checkbox"
                    checked={confirmBillable}
                    onChange={(e) => setConfirmBillable(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-primary"
                  />
                  <span>
                    I confirm starting a potentially billable asynchronous video generation job.
                  </span>
                </label>

                {canGenerate ? (
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={
                      generating || !confirmBillable || !providerStatus?.videoProviderConfigured
                    }
                  >
                    <Film />
                    <span>
                      {generating ? "Queueing Video Job..." : "Start Video Generation Job"}
                    </span>
                  </Button>
                ) : null}
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Video Provider Status</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                No external video provider adapter is configured in this environment. Once a video
                provider is connected, queued jobs will appear in Generation History below.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0">
          <History className="h-4 w-4 text-primary" aria-hidden="true" />
          <CardTitle>Generation History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {(historyQuery.data ?? []).map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2.5"
            >
              <div>
                <span className="font-medium">{job.inputSummary}</span>
                <span className="ml-2 text-muted-foreground">
                  ({job.provider}/{job.modelName})
                </span>
              </div>
              <div className="flex items-center gap-2">
                {job.status === "completed" && (job.result || job.mediaAssetId) ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() =>
                      navigate("/composer", {
                        state: {
                          initialCaption: job.result?.caption ?? "",
                          initialHashtags: job.result?.hashtags ?? [],
                          initialCta: job.result?.suggestedCta ?? "",
                          initialMediaIds: job.mediaAssetId ? [job.mediaAssetId] : [],
                          platformVariants: job.result?.platformVariants ?? [],
                        },
                      })
                    }
                  >
                    <PenSquare className="h-3 w-3" />
                    <span>Use in Composer</span>
                  </Button>
                ) : null}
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
            </div>
          ))}
          {(historyQuery.data ?? []).length === 0 ? (
            <p className="text-muted-foreground">
              No AI generation jobs recorded for this workspace yet.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
