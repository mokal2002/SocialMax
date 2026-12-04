import {
  PLATFORM_CAPABILITY_RULES,
  type AiProviderStatus,
  type MediaAssetSummary,
  type SocialProvider,
} from "@socialmax/shared";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, ImagePlus, Sparkles, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Textarea } from "../../components/ui/textarea";
import { ApiClientError, generateAiImageApi, uploadWorkspaceMediaApi } from "../../lib/api";

interface MediaPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  activePlatform: SocialProvider;
  mediaAssets: MediaAssetSummary[];
  attachedIds: string[];
  aiStatus?: AiProviderStatus;
  onToggleAsset: (assetId: string) => void;
  onAttachAsset: (assetId: string) => void;
}

export function MediaPickerDialog({
  open,
  onOpenChange,
  workspaceId,
  activePlatform,
  mediaAssets,
  attachedIds,
  aiStatus,
  onToggleAsset,
  onAttachAsset,
}: MediaPickerDialogProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<"library" | "upload" | "ai">("library");
  const [uploading, setUploading] = useState(false);

  const [imagePrompt, setImagePrompt] = useState(
    "Minimalist modern product showcase with clean natural lighting",
  );
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:5">("1:1");
  const [style, setStyle] = useState("Modern editorial");
  const [generating, setGenerating] = useState(false);
  const [generatedAsset, setGeneratedAsset] = useState<MediaAssetSummary | null>(null);

  const rule = PLATFORM_CAPABILITY_RULES[activePlatform];
  const anyAiConfigured = Boolean(aiStatus?.geminiConfigured || aiStatus?.openaiConfigured);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const asset = await uploadWorkspaceMediaApi(workspaceId, file);
      await queryClient.invalidateQueries({ queryKey: ["workspace-media", workspaceId] });
      onAttachAsset(asset.id);
      toast.success(`Uploaded "${asset.name}" and attached to ${rule.label}.`);
      setTab("library");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to upload media.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await generateAiImageApi(workspaceId, {
        prompt: imagePrompt,
        aspectRatio,
        style,
        platform: activePlatform,
      });
      setGeneratedAsset(res.asset);
      await queryClient.invalidateQueries({ queryKey: ["workspace-media", workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ["ai-history", workspaceId] });
      toast.success("AI image generated and saved to Media Library.");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "AI image generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Attach Media to {rule.label}</DialogTitle>
          <DialogDescription>
            {rule.notes} (Max {rule.maxMediaCount} item(s): {rule.allowedMediaCategories.join(", ")}
            )
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "library" | "upload" | "ai")}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="library" className="gap-1.5">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Library ({mediaAssets.length})</span>
            </TabsTrigger>
            <TabsTrigger value="upload" className="gap-1.5">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Image</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="library" className="mt-4">
            {mediaAssets.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No media assets in this workspace yet. Switch to <strong>Upload</strong> or{" "}
                <strong>AI Image</strong> to create one.
              </div>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {mediaAssets.map((asset) => {
                  const attached = attachedIds.includes(asset.id);
                  const category = asset.mimeType.startsWith("video/") ? "video" : "image";
                  const compatible = rule.allowedMediaCategories.includes(category);
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => onToggleAsset(asset.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-left text-xs transition ${
                        attached ? "border-primary bg-accent" : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{asset.name}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-muted-foreground">
                          <span>{asset.mimeType}</span>
                          {!compatible ? (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <AlertCircle className="h-3 w-3" /> Incompatible with {rule.label}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <Badge variant={attached ? "accent" : "secondary"}>
                        {attached ? "Attached" : "Select"}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="upload" className="mt-4 space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime"
              onChange={(e) => void handleUpload(e)}
              className="sr-only"
              id="composer-media-upload"
            />
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center">
              <Upload className="mb-2 h-6 w-6 text-primary" />
              <p className="text-sm font-medium">Upload directly to Media Library</p>
              <p className="mt-1 text-xs text-muted-foreground">
                JPEG, PNG, WebP, GIF, MP4, or MOV up to 50 MB. Automatically attaches to{" "}
                {rule.label}.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-4"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? "Uploading..." : "Choose File & Upload"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="mt-4 space-y-4">
            {!anyAiConfigured ? (
              <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                Configure a Gemini or OpenAI API key in{" "}
                <Link to="/settings" className="font-semibold underline">
                  Workspace Settings
                </Link>{" "}
                to generate AI images.
              </div>
            ) : null}

            <form onSubmit={handleGenerateImage} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="composer-ai-img-prompt">Image Prompt</Label>
                <Textarea
                  id="composer-ai-img-prompt"
                  rows={3}
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="composer-ai-img-aspect">Aspect Ratio</Label>
                  <Select
                    value={aspectRatio}
                    onValueChange={(v) => setAspectRatio(v as "1:1" | "16:9" | "9:16" | "4:5")}
                  >
                    <SelectTrigger id="composer-ai-img-aspect">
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
                  <Label htmlFor="composer-ai-img-style">Visual Style</Label>
                  <Input
                    id="composer-ai-img-style"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  />
                </div>
              </div>
              <Button
                type="submit"
                size="sm"
                className="w-full"
                disabled={generating || !anyAiConfigured}
              >
                <Sparkles />
                <span>{generating ? "Generating..." : "Generate Image"}</span>
              </Button>
            </form>

            {generatedAsset ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate font-medium">{generatedAsset.name}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onAttachAsset(generatedAsset.id);
                    toast.success(`Attached "${generatedAsset.name}" to ${rule.label}.`);
                    onOpenChange(false);
                  }}
                >
                  Attach to Post
                </Button>
              </div>
            ) : null}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
