import type { ProviderSetupStatus, SocialAccountSummary } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, KeyRound, Link2, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
  ApiClientError,
  createSocialConnectUrlApi,
  disconnectSocialAccountApi,
  fetchWorkspaceSocialAccounts,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";

export function SocialAccountsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canManage = activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const [showDemo, setShowDemo] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ProviderSetupStatus | null>(null);
  const [accountToDisconnect, setAccountToDisconnect] = useState<SocialAccountSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const accountsQuery = useQuery({
    queryKey: ["social-accounts", workspaceId],
    queryFn: () => fetchWorkspaceSocialAccounts(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const handleConnect = async (provider: ProviderSetupStatus) => {
    if (!workspaceId) return;
    setErrorMsg(null);
    if (!provider.configured) {
      setSelectedProvider(provider);
      return;
    }
    try {
      const authUrl = await createSocialConnectUrlApi(workspaceId, provider.provider);
      window.location.assign(authUrl);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to start OAuth flow.");
    }
  };

  const confirmDisconnect = async () => {
    if (!workspaceId || !accountToDisconnect) return;
    setErrorMsg(null);
    try {
      await disconnectSocialAccountApi(workspaceId, accountToDisconnect.id);
      setAccountToDisconnect(null);
      await queryClient.invalidateQueries({ queryKey: ["social-accounts", workspaceId] });
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : "Failed to disconnect account.");
    }
  };

  const connectedAccounts = accountsQuery.data?.accounts ?? [];
  const providers = accountsQuery.data?.providers ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Social Accounts
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Official OAuth 2.0 connections and per-account capability registry. Tokens stay encrypted
          on the server.
        </p>
      </div>

      <DemoBanner
        title="OAuth Credentials & App Review"
        description="Only configured and approved providers can connect live accounts. Toggle Demo Preview to inspect sample connected cards."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {connectedAccounts.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Connected Workspace Accounts
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {connectedAccounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs dark:border-emerald-900/50 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {acc.displayName}
                    </span>
                    <StatusBadge tone="success">{acc.connectionStatus}</StatusBadge>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {acc.accountType} {acc.username ? `• @${acc.username}` : ""}
                  </div>
                </div>
                {canManage ? (
                  <button
                    type="button"
                    onClick={() => setAccountToDisconnect(acc)}
                    aria-label={`Disconnect ${acc.displayName}`}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {providers.map((provider) => {
          const isDemoSample =
            showDemo && ["instagram", "linkedin", "youtube"].includes(provider.provider);

          return (
            <article
              key={provider.provider}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        {provider.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {provider.oauthSupported ? "OAuth 2.0 Ready" : "Adapter Pending"}
                      </p>
                    </div>
                  </div>

                  {isDemoSample ? (
                    <StatusBadge tone="indigo">DEMO SAMPLE</StatusBadge>
                  ) : provider.configured ? (
                    <StatusBadge tone="success">Configured</StatusBadge>
                  ) : (
                    <StatusBadge tone="warning">Setup Required</StatusBadge>
                  )}
                </div>

                <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{provider.notes}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedProvider(provider)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Setup Checklist
                </button>

                {canManage && provider.oauthSupported ? (
                  <button
                    type="button"
                    onClick={() => void handleConnect(provider)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {provider.configured ? "Connect" : "Configure"}
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      <ModalDialog
        open={Boolean(selectedProvider)}
        onClose={() => setSelectedProvider(null)}
        title={`${selectedProvider?.name ?? ""} Setup Checklist`}
        description="Configure these server-side environment variables and review requirements."
      >
        {selectedProvider ? (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">{selectedProvider.notes}</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedProvider.requiredEnv.map((envVar) => (
                <code
                  key={envVar}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {envVar}
                </code>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Tokens are encrypted with AES-256-GCM and never sent to the browser.</span>
            </div>
          </div>
        ) : null}
      </ModalDialog>

      <ModalDialog
        open={Boolean(accountToDisconnect)}
        onClose={() => setAccountToDisconnect(null)}
        title="Disconnect Social Account?"
        description={`Remove "${accountToDisconnect?.displayName ?? ""}" and delete its encrypted OAuth credentials?`}
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setAccountToDisconnect(null)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmDisconnect()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Disconnect
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
