import type { AiProviderStatus, AiTextTaskType, SocialProvider } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Copy, History, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Separator } from "../../components/ui/separator";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Textarea } from "../../components/ui/textarea";
import { ApiClientError, fetchAiHistory, generateAiTextApi } from "../../lib/api";

export interface AiGeneratedPayload {
  caption: string;
  hashtags: string[];
  suggestedCta?: string;
  platformVariants: Array<{ platform: string; caption: string; hashtags: string[] }>;
}

interface AiAssistantSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  brandVoice?: string;
  brandGuidelines?: string;
  selectedPlatforms: SocialProvider[];
  currentCaption: string;
  aiStatus?: AiProviderStatus;
  onReplaceCaption: (caption: string) => void;
  onAppendCaption: (caption: string) => void;
  onAddHashtags: (hashtags: string[]) => void;
  onApplyCta: (cta: string) => void;
  onApplyPlatformVariants: (
    variants: Array<{ platform: string; caption: string; hashtags: string[] }>,
  ) => void;
}

const ASSISTANT_ACTIONS: Array<{
  id: string;
  label: string;
  taskType: AiTextTaskType;
  usesExisting?: boolean;
  variations?: number;
}> = [
  { id: "caption", label: "Generate caption", taskType: "caption" },
  { id: "hashtags", label: "Generate hashtags", taskType: "hashtags" },
  { id: "caption_hashtags", label: "Caption + hashtags", taskType: "caption_hashtags" },
  { id: "improve", label: "Improve existing", taskType: "rewrite", usesExisting: true },
  { id: "rewrite", label: "Rewrite", taskType: "rewrite", usesExisting: true },
  { id: "shorten", label: "Make shorter", taskType: "shorten", usesExisting: true },
  { id: "expand", label: "Expand", taskType: "expand", usesExisting: true },
  { id: "tone", label: "Change tone", taskType: "rewrite", usesExisting: true },
  { id: "translate", label: "Translate", taskType: "translate", usesExisting: true },
  { id: "variations", label: "3 variations", taskType: "variations", variations: 3 },
  { id: "cta", label: "Call to action", taskType: "cta" },
];

export function AiAssistantSheet({
  open,
  onOpenChange,
  workspaceId,
  brandVoice,
  brandGuidelines,
  selectedPlatforms,
  currentCaption,
  aiStatus,
  onReplaceCaption,
  onAppendCaption,
  onAddHashtags,
  onApplyCta,
  onApplyPlatformVariants,
}: AiAssistantSheetProps) {
  const queryClient = useQueryClient();
  const [sheetTab, setSheetTab] = useState<"generate" | "history">("generate");
  const [actionId, setActionId] = useState("caption_hashtags");
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("Creators & Marketing Teams");
  const [tone, setTone] = useState("Clear & Engaging");
  const [language, setLanguage] = useState("English");
  const [length, setLength] = useState<"short" | "medium" | "long">("medium");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [objective, setObjective] = useState("");
  const [keywordsToInclude, setKeywordsToInclude] = useState("");
  const [hashtagsToAvoid, setHashtagsToAvoid] = useState("");

  const [generating, setGenerating] = useState(false);
  const [previewCaption, setPreviewCaption] = useState("");
  const [previewHashtags, setPreviewHashtags] = useState<string[]>([]);
  const [previewCta, setPreviewCta] = useState("");
  const [variations, setVariations] = useState<string[]>([]);
  const [platformVariants, setPlatformVariants] = useState<
    Array<{ platform: string; caption: string; hashtags: string[] }>
  >([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  const historyQuery = useQuery({
    queryKey: ["ai-history", workspaceId],
    queryFn: () => fetchAiHistory(workspaceId),
    enabled: Boolean(workspaceId && open),
  });

  useEffect(() => {
    if (open && !topic && currentCaption.trim()) {
      setTopic(currentCaption.trim().slice(0, 140));
    }
  }, [open, currentCaption, topic]);

  const anyConfigured = Boolean(aiStatus?.geminiConfigured || aiStatus?.openaiConfigured);
  const selectedAction = ASSISTANT_ACTIONS.find((a) => a.id === actionId) ?? ASSISTANT_ACTIONS[0]!;

  const runGeneration = async () => {
    const effectiveTopic = topic.trim() || currentCaption.trim();
    if (effectiveTopic.length < 3) {
      toast.error("Enter a topic or draft caption (at least 3 characters).");
      return;
    }

    setGenerating(true);
    try {
      const job = await generateAiTextApi(workspaceId, {
        taskType: selectedAction.taskType,
        topic: effectiveTopic,
        platforms: selectedPlatforms.length > 0 ? selectedPlatforms : ["linkedin"],
        tone,
        language,
        targetLanguage: selectedAction.taskType === "translate" ? language : undefined,
        audience: audience.trim() || "General audience",
        length,
        referenceText: selectedAction.usesExisting ? currentCaption : "",
        objective: objective.trim() || undefined,
        keywordsToInclude: keywordsToInclude.trim() || undefined,
        hashtagsToAvoid: hashtagsToAvoid.trim() || undefined,
        variationCount: selectedAction.variations ?? 1,
      });

      if (job.result) {
        setPreviewCaption(job.result.caption);
        setPreviewHashtags(job.result.hashtags);
        setPreviewCta(job.result.suggestedCta ?? "");
        setVariations(job.result.variations ?? []);
        setPlatformVariants(job.result.platformVariants ?? []);
        setWarnings(job.result.warnings ?? []);
        toast.success("AI suggestions ready.");
      }
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "AI generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden bg-background p-0 text-foreground sm:max-w-lg"
      >
        <div className="border-b px-5 py-4 pr-12">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">AI Writing Assistant</h2>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Generate, refine, and apply content directly without leaving your draft.
          </p>
        </div>

        <Tabs
          value={sheetTab}
          onValueChange={(v) => setSheetTab(v as "generate" | "history")}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="border-b px-5 py-2.5">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="generate" className="gap-1.5">
                <Wand2 className="h-3.5 w-3.5" />
                <span>Assistant</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1.5">
                <History className="h-3.5 w-3.5" />
                <span>Recent Outputs</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="generate" className="mt-0 flex-1 space-y-4 overflow-y-auto p-5">
            {!anyConfigured ? (
              <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                Add a Gemini or OpenAI key in{" "}
                <Link to="/settings" className="font-semibold underline">
                  Workspace Settings
                </Link>{" "}
                to enable live AI generation.
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label>Action</Label>
              <div className="flex flex-wrap gap-1.5">
                {ASSISTANT_ACTIONS.map((act) => (
                  <Button
                    key={act.id}
                    type="button"
                    size="sm"
                    variant={actionId === act.id ? "default" : "outline"}
                    onClick={() => setActionId(act.id)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {act.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assistant-topic">Topic or Product</Label>
              <Textarea
                id="assistant-topic"
                rows={2}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="What is this post about?"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="assistant-tone">Tone of Voice</Label>
                <Input id="assistant-tone" value={tone} onChange={(e) => setTone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assistant-length">Length</Label>
                <Select
                  value={length}
                  onValueChange={(v) => setLength(v as "short" | "medium" | "long")}
                >
                  <SelectTrigger id="assistant-length">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="short">Short</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="long">Long</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assistant-audience">Target Audience</Label>
                <Input
                  id="assistant-audience"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assistant-language">Language</Label>
                <Input
                  id="assistant-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {showAdvanced ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              <span>Advanced options (objective, keywords, brand voice)</span>
            </button>

            {showAdvanced ? (
              <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
                <div className="space-y-1.5">
                  <Label htmlFor="assistant-objective">Campaign Objective</Label>
                  <Input
                    id="assistant-objective"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    placeholder="e.g. Drive signups, Build awareness"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="assistant-keywords">Keywords to Include</Label>
                  <Input
                    id="assistant-keywords"
                    value={keywordsToInclude}
                    onChange={(e) => setKeywordsToInclude(e.target.value)}
                    placeholder="e.g. automation, workflow"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="assistant-avoid">Hashtags to Avoid</Label>
                  <Input
                    id="assistant-avoid"
                    value={hashtagsToAvoid}
                    onChange={(e) => setHashtagsToAvoid(e.target.value)}
                    placeholder="e.g. #fyp, #viral"
                  />
                </div>
                <div className="text-[11px] text-muted-foreground">
                  <strong>Brand Voice:</strong> {brandVoice || "Default"}
                  {brandGuidelines ? ` · ${brandGuidelines.slice(0, 80)}` : ""}
                </div>
              </div>
            ) : null}

            <Button
              type="button"
              className="w-full"
              disabled={generating || !anyConfigured}
              onClick={() => void runGeneration()}
            >
              <Sparkles />
              <span>{generating ? "Generating..." : `Run: ${selectedAction.label}`}</span>
            </Button>

            {generating ? (
              <div className="space-y-2">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-6 w-40" />
              </div>
            ) : null}

            {previewCaption || previewHashtags.length > 0 || previewCta ? (
              <>
                <Separator />
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Editable AI Preview</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={generating}
                      onClick={() => void runGeneration()}
                      className="h-7 px-2 text-xs"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Regenerate</span>
                    </Button>
                  </div>

                  {variations.length > 1 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {variations.map((v, idx) => (
                        <Button
                          key={idx}
                          type="button"
                          size="sm"
                          variant={previewCaption === v ? "secondary" : "outline"}
                          onClick={() => setPreviewCaption(v)}
                          className="h-7 text-xs"
                        >
                          Option {idx + 1}
                        </Button>
                      ))}
                    </div>
                  ) : null}

                  <Textarea
                    rows={4}
                    aria-label="AI generated caption preview"
                    value={previewCaption}
                    onChange={(e) => setPreviewCaption(e.target.value)}
                  />

                  {previewHashtags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {previewHashtags.map((tag) => (
                        <Badge key={tag} variant="accent">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  {previewCta ? (
                    <div className="rounded-lg border bg-muted/40 p-2.5 text-xs">
                      <strong>Suggested CTA:</strong> {previewCta}
                    </div>
                  ) : null}

                  {warnings.length > 0 ? (
                    <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 p-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                      {warnings.join(" · ")}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        onReplaceCaption(previewCaption);
                        toast.success("Replaced draft caption.");
                      }}
                    >
                      Replace Caption
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onAppendCaption(previewCaption);
                        toast.success("Appended to draft caption.");
                      }}
                    >
                      Append
                    </Button>
                    {previewHashtags.length > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onAddHashtags(previewHashtags);
                          toast.success("Added hashtags to post.");
                        }}
                      >
                        Add Hashtags
                      </Button>
                    ) : null}
                    {previewCta ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onApplyCta(previewCta);
                          toast.success("Applied CTA.");
                        }}
                      >
                        Apply CTA
                      </Button>
                    ) : null}
                    {platformVariants.length > 0 ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          onApplyPlatformVariants(platformVariants);
                          toast.success("Applied platform-tailored variants.");
                        }}
                      >
                        Apply Platform Variants
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const text = `${previewCaption}${previewHashtags.length > 0 ? `\n\n${previewHashtags.join(" ")}` : ""}`;
                        void navigator.clipboard?.writeText(text).catch(() => undefined);
                        toast.success("Copied AI output.");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </Button>
                  </div>
                </div>
              </>
            ) : null}
          </TabsContent>

          <TabsContent value="history" className="mt-0 flex-1 space-y-2.5 overflow-y-auto p-5">
            {historyQuery.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (historyQuery.data ?? []).filter((j) => j.status === "completed" && j.result)
                .length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No completed AI text outputs in this workspace yet.
              </p>
            ) : (
              (historyQuery.data ?? [])
                .filter((j) => j.status === "completed" && j.result)
                .map((job) => (
                  <div key={job.id} className="space-y-2 rounded-lg border p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{job.inputSummary}</span>
                      <Badge variant="secondary">{job.provider}</Badge>
                    </div>
                    <p className="line-clamp-3 text-muted-foreground">{job.result?.caption}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => {
                          if (!job.result) return;
                          setPreviewCaption(job.result.caption);
                          setPreviewHashtags(job.result.hashtags);
                          setPreviewCta(job.result.suggestedCta ?? "");
                          setPlatformVariants(job.result.platformVariants ?? []);
                          setSheetTab("generate");
                        }}
                      >
                        Preview & Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          if (!job.result) return;
                          onReplaceCaption(job.result.caption);
                          if (job.result.hashtags.length > 0) {
                            onAddHashtags(job.result.hashtags);
                          }
                          toast.success("Applied saved AI output to draft.");
                        }}
                      >
                        Apply to Draft
                      </Button>
                    </div>
                  </div>
                ))
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
