import type { ProviderSetupStatus, SocialAccountSummary } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, KeyRound, Link2, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Alert, AlertDescription } from "../../components/ui/alert";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { DemoBanner } from "../../components/ui/DemoBanner";
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Skeleton } from "../../components/ui/skeleton";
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
      const msg = err instanceof ApiClientError ? err.message : "Failed to start OAuth flow.";
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const confirmDisconnect = async () => {
    if (!workspaceId || !accountToDisconnect) return;
    setErrorMsg(null);
    try {
      await disconnectSocialAccountApi(workspaceId, accountToDisconnect.id);
      toast.success(`Disconnected ${accountToDisconnect.displayName}.`);
      setAccountToDisconnect(null);
      await queryClient.invalidateQueries({ queryKey: ["social-accounts", workspaceId] });
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Failed to disconnect account.";
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const connectedAccounts = accountsQuery.data?.accounts ?? [];
  const providers = accountsQuery.data?.providers ?? [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Social Accounts"
        description="Connect channels via OAuth 2.0. Credentials stay encrypted on the server."
        actions={
          canManage ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/settings">
                <KeyRound />
                <span>Configure App Keys</span>
              </Link>
            </Button>
          ) : null
        }
      />

      <DemoBanner
        description="Only configured providers can connect live accounts. Toggle Demo Preview to inspect sample connected cards."
        showDemo={showDemo}
        onToggleDemo={() => setShowDemo((prev) => !prev)}
      />

      {errorMsg ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      ) : null}

      {connectedAccounts.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Connected Channels</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {connectedAccounts.map((acc) => (
              <Card key={acc.id} className="h-full border-emerald-500/30">
                <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="truncate">{acc.displayName}</CardTitle>
                      <Badge variant="success">{acc.connectionStatus}</Badge>
                    </div>
                    <CardDescription className="mt-1">
                      {acc.accountType} {acc.username ? `· @${acc.username}` : ""}
                    </CardDescription>
                  </div>
                  {canManage ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setAccountToDisconnect(acc)}
                      aria-label={`Disconnect ${acc.displayName}`}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : null}
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {accountsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-full">
              <CardHeader>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {providers.map((provider) => {
            const isDemoSample =
              showDemo && ["instagram", "linkedin", "youtube"].includes(provider.provider);

            return (
              <Card key={provider.provider} className="flex h-full flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <CardTitle>{provider.name}</CardTitle>
                        <CardDescription className="mt-0.5 text-xs">
                          {provider.oauthSupported ? "OAuth 2.0 Ready" : "Adapter Pending"}
                        </CardDescription>
                      </div>
                    </div>

                    {isDemoSample ? (
                      <Badge variant="accent">Demo</Badge>
                    ) : provider.configured ? (
                      <Badge variant="success">Configured</Badge>
                    ) : (
                      <Badge variant="warning">Setup Required</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs leading-relaxed text-muted-foreground">{provider.notes}</p>
                </CardContent>
                <CardFooter className="justify-between border-t pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedProvider(provider)}
                  >
                    <KeyRound />
                    <span>Setup Checklist</span>
                  </Button>

                  {canManage && provider.oauthSupported ? (
                    <Button
                      type="button"
                      size="sm"
                      variant={provider.configured ? "default" : "outline"}
                      onClick={() => void handleConnect(provider)}
                    >
                      <Link2 />
                      <span>{provider.configured ? "Connect" : "Configure"}</span>
                    </Button>
                  ) : (
                    <Badge variant="outline" className="text-[11px]">
                      Adapter Pending
                    </Badge>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(selectedProvider)}
        onOpenChange={(open) => (!open ? setSelectedProvider(null) : undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedProvider?.name ?? ""} Setup Checklist</DialogTitle>
            <DialogDescription>
              Add these OAuth credentials in Workspace Settings or server environment variables.
            </DialogDescription>
          </DialogHeader>
          {selectedProvider ? (
            <div className="space-y-4 text-sm">
              <p className="text-muted-foreground">{selectedProvider.notes}</p>
              <div className="flex flex-wrap gap-1.5">
                {selectedProvider.requiredEnv.map((envVar) => (
                  <code key={envVar} className="rounded-md border bg-muted px-2 py-1 text-xs">
                    {envVar}
                  </code>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tokens are encrypted with AES-256-GCM and never exposed to the browser.</span>
              </div>
              <DialogFooter>
                <Button asChild size="sm" onClick={() => setSelectedProvider(null)}>
                  <Link to="/settings">Open Settings</Link>
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(accountToDisconnect)}
        onOpenChange={(open) => (!open ? setAccountToDisconnect(null) : undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Social Account?</DialogTitle>
            <DialogDescription>
              Remove &ldquo;{accountToDisconnect?.displayName ?? ""}&rdquo; and delete its encrypted
              OAuth credentials?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAccountToDisconnect(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmDisconnect()}>
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
