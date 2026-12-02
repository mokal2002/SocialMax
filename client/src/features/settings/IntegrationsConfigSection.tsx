import type {
  SecretFieldStatus,
  UpdateWorkspaceIntegrationsConfigInput,
  WorkspaceIntegrationsConfigSummary,
} from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { StatusBadge } from "../../components/ui/StatusBadge";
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
    return <StatusBadge tone="neutral">Not configured</StatusBadge>;
  }
  const sourceLabel = status.source === "workspace" ? "UI" : ".env";
  return (
    <StatusBadge tone="success">
      {sourceLabel} ({status.hint ?? "••••"})
    </StatusBadge>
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

  // Non-secret fields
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

  // Secret inputs (blank = keep existing)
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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            API Keys, AI Models & App OAuth Credentials
          </h2>
        </div>
        {configQuery.isLoading ? (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Configure AI keys, model IDs, Google Drive, and social OAuth app credentials directly from
        the UI. Secrets are encrypted at rest with AES-256-GCM and never returned to the browser.
        Leave a secret field blank to keep its existing value.
      </p>

      <form onSubmit={handleSave} className="mt-5 space-y-6">
        {/* AI Providers */}
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            AI Providers & Models
          </h3>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="cfg-gemini-key"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Gemini API Key
                </label>
                <div className="flex items-center gap-1.5">
                  {cfg ? <SecretBadge status={cfg.ai.geminiApiKey} /> : null}
                  {cfg?.ai.geminiApiKey.source === "workspace" ? (
                    <button
                      type="button"
                      onClick={() => void handleClearSecret("geminiApiKey", "Gemini API Key")}
                      className="text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
              <input
                id="cfg-gemini-key"
                type="password"
                autoComplete="off"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIza... (leave blank to keep existing)"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-gemini-model"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Gemini Text Model
              </label>
              <input
                id="cfg-gemini-model"
                type="text"
                value={geminiTextModel}
                onChange={(e) => setGeminiTextModel(e.target.value)}
                placeholder="gemini-3-flash-preview"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="cfg-openai-key"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  OpenAI API Key (Optional)
                </label>
                <div className="flex items-center gap-1.5">
                  {cfg ? <SecretBadge status={cfg.ai.openaiApiKey} /> : null}
                  {cfg?.ai.openaiApiKey.source === "workspace" ? (
                    <button
                      type="button"
                      onClick={() => void handleClearSecret("openaiApiKey", "OpenAI API Key")}
                      className="text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
              <input
                id="cfg-openai-key"
                type="password"
                autoComplete="off"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                placeholder="sk-... (leave blank to keep existing)"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-openai-model"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                OpenAI Text Model
              </label>
              <input
                id="cfg-openai-model"
                type="text"
                value={openaiTextModel}
                onChange={(e) => setOpenaiTextModel(e.target.value)}
                placeholder="gpt-4o-mini"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Google Drive */}
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Google Drive OAuth App
            </h3>
            {cfg ? (
              <StatusBadge tone={cfg.googleDrive.configured ? "success" : "neutral"}>
                {cfg.googleDrive.configured ? "Ready" : "Incomplete"}
              </StatusBadge>
            ) : null}
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="cfg-gdrive-id"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Google Client ID
              </label>
              <input
                id="cfg-gdrive-id"
                type="text"
                value={googleClientId}
                onChange={(e) => setGoogleClientId(e.target.value)}
                placeholder="12345.apps.googleusercontent.com"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="cfg-gdrive-secret"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Google Client Secret
                </label>
                <div className="flex items-center gap-1.5">
                  {cfg ? <SecretBadge status={cfg.googleDrive.clientSecret} /> : null}
                  {cfg?.googleDrive.clientSecret.source === "workspace" ? (
                    <button
                      type="button"
                      onClick={() =>
                        void handleClearSecret("googleClientSecret", "Google Client Secret")
                      }
                      className="text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>
              <input
                id="cfg-gdrive-secret"
                type="password"
                autoComplete="off"
                value={googleClientSecret}
                onChange={(e) => setGoogleClientSecret(e.target.value)}
                placeholder="GOCSPX-... (leave blank to keep existing)"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-gdrive-redirect"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Google Redirect URI
              </label>
              <input
                id="cfg-gdrive-redirect"
                type="text"
                value={googleRedirectUri}
                onChange={(e) => setGoogleRedirectUri(e.target.value)}
                placeholder="http://localhost:5000/api/v1/integrations/google-drive/callback"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-gdrive-folder"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Root Folder ID (Optional)
              </label>
              <input
                id="cfg-gdrive-folder"
                type="text"
                value={googleDriveRootFolderId}
                onChange={(e) => setGoogleDriveRootFolderId(e.target.value)}
                placeholder="Auto-creates SocialMax folder if blank"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Social OAuth Apps */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Meta */}
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Meta (FB / IG)
              </h3>
              {cfg ? (
                <StatusBadge tone={cfg.meta.configured ? "success" : "neutral"}>
                  {cfg.meta.configured ? "Ready" : "Incomplete"}
                </StatusBadge>
              ) : null}
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="cfg-meta-id"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  App ID
                </label>
                <input
                  id="cfg-meta-id"
                  type="text"
                  value={metaAppId}
                  onChange={(e) => setMetaAppId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor="cfg-meta-secret"
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    App Secret
                  </label>
                  {cfg ? <SecretBadge status={cfg.meta.appSecret} /> : null}
                </div>
                <input
                  id="cfg-meta-secret"
                  type="password"
                  autoComplete="off"
                  value={metaAppSecret}
                  onChange={(e) => setMetaAppSecret(e.target.value)}
                  placeholder="Keep existing if blank"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {cfg?.meta.appSecret.source === "workspace" ? (
                  <button
                    type="button"
                    onClick={() => void handleClearSecret("metaAppSecret", "Meta App Secret")}
                    className="mt-1 text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Clear stored secret
                  </button>
                ) : null}
              </div>
              <div>
                <label
                  htmlFor="cfg-meta-redirect"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Redirect URI
                </label>
                <input
                  id="cfg-meta-redirect"
                  type="text"
                  value={metaRedirectUri}
                  onChange={(e) => setMetaRedirectUri(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* LinkedIn */}
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">LinkedIn</h3>
              {cfg ? (
                <StatusBadge tone={cfg.linkedin.configured ? "success" : "neutral"}>
                  {cfg.linkedin.configured ? "Ready" : "Incomplete"}
                </StatusBadge>
              ) : null}
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="cfg-li-id"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Client ID
                </label>
                <input
                  id="cfg-li-id"
                  type="text"
                  value={linkedinClientId}
                  onChange={(e) => setLinkedinClientId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor="cfg-li-secret"
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Client Secret
                  </label>
                  {cfg ? <SecretBadge status={cfg.linkedin.clientSecret} /> : null}
                </div>
                <input
                  id="cfg-li-secret"
                  type="password"
                  autoComplete="off"
                  value={linkedinClientSecret}
                  onChange={(e) => setLinkedinClientSecret(e.target.value)}
                  placeholder="Keep existing if blank"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {cfg?.linkedin.clientSecret.source === "workspace" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleClearSecret("linkedinClientSecret", "LinkedIn Client Secret")
                    }
                    className="mt-1 text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Clear stored secret
                  </button>
                ) : null}
              </div>
              <div>
                <label
                  htmlFor="cfg-li-redirect"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Redirect URI
                </label>
                <input
                  id="cfg-li-redirect"
                  type="text"
                  value={linkedinRedirectUri}
                  onChange={(e) => setLinkedinRedirectUri(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* YouTube */}
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">YouTube</h3>
              {cfg ? (
                <StatusBadge tone={cfg.youtube.configured ? "success" : "neutral"}>
                  {cfg.youtube.configured ? "Ready" : "Incomplete"}
                </StatusBadge>
              ) : null}
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="cfg-yt-id"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Client ID
                </label>
                <input
                  id="cfg-yt-id"
                  type="text"
                  value={youtubeClientId}
                  onChange={(e) => setYoutubeClientId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor="cfg-yt-secret"
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Client Secret
                  </label>
                  {cfg ? <SecretBadge status={cfg.youtube.clientSecret} /> : null}
                </div>
                <input
                  id="cfg-yt-secret"
                  type="password"
                  autoComplete="off"
                  value={youtubeClientSecret}
                  onChange={(e) => setYoutubeClientSecret(e.target.value)}
                  placeholder="Keep existing if blank"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {cfg?.youtube.clientSecret.source === "workspace" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleClearSecret("youtubeClientSecret", "YouTube Client Secret")
                    }
                    className="mt-1 text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Clear stored secret
                  </button>
                ) : null}
              </div>
              <div>
                <label
                  htmlFor="cfg-yt-redirect"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Redirect URI
                </label>
                <input
                  id="cfg-yt-redirect"
                  type="text"
                  value={youtubeRedirectUri}
                  onChange={(e) => setYoutubeRedirectUri(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Integration Settings"}
          </button>
        </div>
      </form>
    </section>
  );
}
