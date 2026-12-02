import type {
  SecretFieldStatus,
  UpdateWorkspaceIntegrationsConfigInput,
  WorkspaceIntegrationsConfigSummary,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  ApiClientError,
  fetchWorkspaceIntegrationsConfig,
  updateWorkspaceIntegrationsConfigApi,
} from "../../lib/api";

interface IntegrationsConfigSectionProps {
  workspaceId: string;
  canManage: boolean;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

function SecretBadge({ status }: { status: SecretFieldStatus }) {
  if (!status.configured) {
    return <Badge variant="secondary">Not configured</Badge>;
  }
  const sourceLabel = status.source === "workspace" ? "UI" : ".env";
  return (
    <Badge variant="success">
      {sourceLabel} ({status.hint ?? "••••"})
    </Badge>
  );
}

export function IntegrationsConfigSection({
  workspaceId,
  canManage,
  onSuccess,
  onError,
}: IntegrationsConfigSectionProps) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const [geminiTextModel, setGeminiTextModel] = useState("gemini-3-flash-preview");
  const [openaiTextModel, setOpenaiTextModel] = useState("gpt-4o-mini");
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleRedirectUri, setGoogleRedirectUri] = useState("");
  const [googleDriveRootFolderId, setGoogleDriveRootFolderId] = useState("");
  const [metaAppId, setMetaAppId] = useState("");
  const [metaRedirectUri, setMetaRedirectUri] = useState("");
  const [linkedinClientId, setLinkedinClientId] = useState("");
  const [linkedinRedirectUri, setLinkedinRedirectUri] = useState("");
  const [youtubeClientId, setYoutubeClientId] = useState("");
  const [youtubeRedirectUri, setYoutubeRedirectUri] = useState("");

  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [googleClientSecret, setGoogleClientSecret] = useState("");
  const [metaAppSecret, setMetaAppSecret] = useState("");
  const [linkedinClientSecret, setLinkedinClientSecret] = useState("");
  const [youtubeClientSecret, setYoutubeClientSecret] = useState("");

  const configQuery = useQuery({
    queryKey: ["workspace-integrations-config", workspaceId],
    queryFn: () => fetchWorkspaceIntegrationsConfig(workspaceId),
    enabled: Boolean(workspaceId && canManage),
  });

  useEffect(() => {
    const cfg = configQuery.data;
    if (!cfg) return;
    setGeminiTextModel(cfg.ai.geminiTextModel);
    setOpenaiTextModel(cfg.ai.openaiTextModel);
    setGoogleClientId(cfg.googleDrive.clientId);
    setGoogleRedirectUri(cfg.googleDrive.redirectUri);
    setGoogleDriveRootFolderId(cfg.googleDrive.rootFolderId);
    setMetaAppId(cfg.meta.appId);
    setMetaRedirectUri(cfg.meta.redirectUri);
    setLinkedinClientId(cfg.linkedin.clientId);
    setLinkedinRedirectUri(cfg.linkedin.redirectUri);
    setYoutubeClientId(cfg.youtube.clientId);
    setYoutubeRedirectUri(cfg.youtube.redirectUri);
  }, [configQuery.data]);

  if (!canManage) {
    return null;
  }

  const cfg: WorkspaceIntegrationsConfigSummary | undefined = configQuery.data;

  const invalidateAllIntegrationQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["workspace-integrations-config", workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ["ai-status", workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ["drive-status", workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ["social-accounts", workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ["workspace-audit-logs", workspaceId] }),
    ]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: UpdateWorkspaceIntegrationsConfigInput = {
        geminiTextModel,
        openaiTextModel,
        googleClientId,
        googleRedirectUri,
        googleDriveRootFolderId,
        metaAppId,
        metaRedirectUri,
        linkedinClientId,
        linkedinRedirectUri,
        youtubeClientId,
        youtubeRedirectUri,
      };
      if (geminiApiKey.trim()) payload.geminiApiKey = geminiApiKey.trim();
      if (openaiApiKey.trim()) payload.openaiApiKey = openaiApiKey.trim();
      if (googleClientSecret.trim()) payload.googleClientSecret = googleClientSecret.trim();
      if (metaAppSecret.trim()) payload.metaAppSecret = metaAppSecret.trim();
      if (linkedinClientSecret.trim()) payload.linkedinClientSecret = linkedinClientSecret.trim();
      if (youtubeClientSecret.trim()) payload.youtubeClientSecret = youtubeClientSecret.trim();

      await updateWorkspaceIntegrationsConfigApi(workspaceId, payload);
      setGeminiApiKey("");
      setOpenaiApiKey("");
      setGoogleClientSecret("");
      setMetaAppSecret("");
      setLinkedinClientSecret("");
      setYoutubeClientSecret("");
      await invalidateAllIntegrationQueries();
      onSuccess("Integration credentials and AI settings saved securely.");
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : "Failed to save integration settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleClearSecret = async (
    field:
      | "geminiApiKey"
      | "openaiApiKey"
      | "googleClientSecret"
      | "metaAppSecret"
      | "linkedinClientSecret"
      | "youtubeClientSecret",
    label: string,
  ) => {
    setSaving(true);
    try {
      await updateWorkspaceIntegrationsConfigApi(workspaceId, { [field]: null });
      await invalidateAllIntegrationQueries();
      onSuccess(`Cleared stored ${label}.`);
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : `Failed to clear ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
            <CardTitle>API Keys, AI Models &amp; App OAuth Credentials</CardTitle>
          </div>
          {configQuery.isLoading ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
            </span>
          ) : null}
        </div>
        <CardDescription>
          Configure AI keys, model IDs, Google Drive, and social OAuth app credentials directly from
          the UI. Secrets are encrypted at rest with AES-256-GCM and never returned to the browser.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-semibold">AI Providers &amp; Models</h3>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="cfg-gemini-key">Gemini API Key</Label>
                  <div className="flex items-center gap-1.5">
                    {cfg ? <SecretBadge status={cfg.ai.geminiApiKey} /> : null}
                    {cfg?.ai.geminiApiKey.source === "workspace" ? (
                      <button
                        type="button"
                        onClick={() => void handleClearSecret("geminiApiKey", "Gemini API Key")}
                        className="text-[11px] font-medium text-destructive hover:underline"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                </div>
                <Input
                  id="cfg-gemini-key"
                  type="password"
                  autoComplete="off"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="AIza... (leave blank to keep existing)"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cfg-gemini-model">Gemini Text Model</Label>
                <Input
                  id="cfg-gemini-model"
                  value={geminiTextModel}
                  onChange={(e) => setGeminiTextModel(e.target.value)}
                  placeholder="gemini-3-flash-preview"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="cfg-openai-key">OpenAI API Key (Optional)</Label>
                  <div className="flex items-center gap-1.5">
                    {cfg ? <SecretBadge status={cfg.ai.openaiApiKey} /> : null}
                    {cfg?.ai.openaiApiKey.source === "workspace" ? (
                      <button
                        type="button"
                        onClick={() => void handleClearSecret("openaiApiKey", "OpenAI API Key")}
                        className="text-[11px] font-medium text-destructive hover:underline"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                </div>
                <Input
                  id="cfg-openai-key"
                  type="password"
                  autoComplete="off"
                  value={openaiApiKey}
                  onChange={(e) => setOpenaiApiKey(e.target.value)}
                  placeholder="sk-... (leave blank to keep existing)"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cfg-openai-model">OpenAI Text Model</Label>
                <Input
                  id="cfg-openai-model"
                  value={openaiTextModel}
                  onChange={(e) => setOpenaiTextModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Google Drive OAuth App</h3>
              {cfg ? (
                <Badge variant={cfg.googleDrive.configured ? "success" : "secondary"}>
                  {cfg.googleDrive.configured ? "Ready" : "Incomplete"}
                </Badge>
              ) : null}
            </div>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cfg-gdrive-id">Google Client ID</Label>
                <Input
                  id="cfg-gdrive-id"
                  value={googleClientId}
                  onChange={(e) => setGoogleClientId(e.target.value)}
                  placeholder="12345.apps.googleusercontent.com"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="cfg-gdrive-secret">Google Client Secret</Label>
                  <div className="flex items-center gap-1.5">
                    {cfg ? <SecretBadge status={cfg.googleDrive.clientSecret} /> : null}
                    {cfg?.googleDrive.clientSecret.source === "workspace" ? (
                      <button
                        type="button"
                        onClick={() =>
                          void handleClearSecret("googleClientSecret", "Google Client Secret")
                        }
                        className="text-[11px] font-medium text-destructive hover:underline"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                </div>
                <Input
                  id="cfg-gdrive-secret"
                  type="password"
                  autoComplete="off"
                  value={googleClientSecret}
                  onChange={(e) => setGoogleClientSecret(e.target.value)}
                  placeholder="GOCSPX-... (leave blank to keep existing)"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cfg-gdrive-redirect">Google Redirect URI</Label>
                <Input
                  id="cfg-gdrive-redirect"
                  value={googleRedirectUri}
                  onChange={(e) => setGoogleRedirectUri(e.target.value)}
                  placeholder="http://localhost:5000/api/v1/integrations/google-drive/callback"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cfg-gdrive-folder">Root Folder ID (Optional)</Label>
                <Input
                  id="cfg-gdrive-folder"
                  value={googleDriveRootFolderId}
                  onChange={(e) => setGoogleDriveRootFolderId(e.target.value)}
                  placeholder="Auto-creates SocialMax folder if blank"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Meta (FB / IG)</h3>
                {cfg ? (
                  <Badge variant={cfg.meta.configured ? "success" : "secondary"}>
                    {cfg.meta.configured ? "Ready" : "Incomplete"}
                  </Badge>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-meta-id">App ID</Label>
                <Input
                  id="cfg-meta-id"
                  value={metaAppId}
                  onChange={(e) => setMetaAppId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <Label htmlFor="cfg-meta-secret">App Secret</Label>
                  {cfg ? <SecretBadge status={cfg.meta.appSecret} /> : null}
                </div>
                <Input
                  id="cfg-meta-secret"
                  type="password"
                  autoComplete="off"
                  value={metaAppSecret}
                  onChange={(e) => setMetaAppSecret(e.target.value)}
                  placeholder="Keep existing if blank"
                />
                {cfg?.meta.appSecret.source === "workspace" ? (
                  <button
                    type="button"
                    onClick={() => void handleClearSecret("metaAppSecret", "Meta App Secret")}
                    className="text-[11px] font-medium text-destructive hover:underline"
                  >
                    Clear stored secret
                  </button>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-meta-redirect">Redirect URI</Label>
                <Input
                  id="cfg-meta-redirect"
                  value={metaRedirectUri}
                  onChange={(e) => setMetaRedirectUri(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">LinkedIn</h3>
                {cfg ? (
                  <Badge variant={cfg.linkedin.configured ? "success" : "secondary"}>
                    {cfg.linkedin.configured ? "Ready" : "Incomplete"}
                  </Badge>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-li-id">Client ID</Label>
                <Input
                  id="cfg-li-id"
                  value={linkedinClientId}
                  onChange={(e) => setLinkedinClientId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <Label htmlFor="cfg-li-secret">Client Secret</Label>
                  {cfg ? <SecretBadge status={cfg.linkedin.clientSecret} /> : null}
                </div>
                <Input
                  id="cfg-li-secret"
                  type="password"
                  autoComplete="off"
                  value={linkedinClientSecret}
                  onChange={(e) => setLinkedinClientSecret(e.target.value)}
                  placeholder="Keep existing if blank"
                />
                {cfg?.linkedin.clientSecret.source === "workspace" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleClearSecret("linkedinClientSecret", "LinkedIn Client Secret")
                    }
                    className="text-[11px] font-medium text-destructive hover:underline"
                  >
                    Clear stored secret
                  </button>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-li-redirect">Redirect URI</Label>
                <Input
                  id="cfg-li-redirect"
                  value={linkedinRedirectUri}
                  onChange={(e) => setLinkedinRedirectUri(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">YouTube</h3>
                {cfg ? (
                  <Badge variant={cfg.youtube.configured ? "success" : "secondary"}>
                    {cfg.youtube.configured ? "Ready" : "Incomplete"}
                  </Badge>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-yt-id">Client ID</Label>
                <Input
                  id="cfg-yt-id"
                  value={youtubeClientId}
                  onChange={(e) => setYoutubeClientId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <Label htmlFor="cfg-yt-secret">Client Secret</Label>
                  {cfg ? <SecretBadge status={cfg.youtube.clientSecret} /> : null}
                </div>
                <Input
                  id="cfg-yt-secret"
                  type="password"
                  autoComplete="off"
                  value={youtubeClientSecret}
                  onChange={(e) => setYoutubeClientSecret(e.target.value)}
                  placeholder="Keep existing if blank"
                />
                {cfg?.youtube.clientSecret.source === "workspace" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleClearSecret("youtubeClientSecret", "YouTube Client Secret")
                    }
                    className="text-[11px] font-medium text-destructive hover:underline"
                  >
                    Clear stored secret
                  </button>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-yt-redirect">Redirect URI</Label>
                <Input
                  id="cfg-yt-redirect"
                  value={youtubeRedirectUri}
                  onChange={(e) => setYoutubeRedirectUri(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Integration Settings"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
