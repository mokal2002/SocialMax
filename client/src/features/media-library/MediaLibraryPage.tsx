import type { MediaAssetSummary } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Cloud,
  FolderOpen,
  Grid,
  HardDrive,
  List,
  Lock,
  PenSquare,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/input";
import { PageTransition } from "../../components/ui/MotionPrimitives";
import { PageHeader } from "../../components/ui/PageHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Skeleton } from "../../components/ui/skeleton";
import {
  ApiClientError,
  createDriveConnectUrlApi,
  deleteWorkspaceMediaApi,
  disconnectDriveApi,
  fetchDriveStatus,
  fetchWorkspaceMedia,
  uploadWorkspaceMediaApi,
} from "../../lib/api";
import { useAuth } from "../auth/useAuth";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaLibraryPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace } = useAuth();
  const workspaceId = activeWorkspace?.id;
  const canEdit =
    activeWorkspace?.role === "owner" ||
    activeWorkspace?.role === "admin" ||
    activeWorkspace?.role === "editor";
  const canManageDrive = activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [mimeFilter, setMimeFilter] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<MediaAssetSummary | null>(null);
  const [driveSetupModalOpen, setDriveSetupModalOpen] = useState(false);
  const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);

  const driveQuery = useQuery({
    queryKey: ["drive-status", workspaceId],
    queryFn: () => fetchDriveStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const mediaQuery = useQuery({
    queryKey: ["workspace-media", workspaceId, query, mimeFilter],
    queryFn: () =>
      fetchWorkspaceMedia(workspaceId!, {
        q: query.trim() || undefined,
        mimeType: mimeFilter === "all" ? undefined : mimeFilter,
      }),
    enabled: Boolean(workspaceId),
  });

  if (!workspaceId) {
    return (
      <EmptyState
        icon={<FolderOpen className="h-5 w-5" />}
        title="No active workspace"
        description="Select or create a workspace to manage media."
      />
    );
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadWorkspaceMediaApi(workspaceId, file);
      toast.success(`Uploaded "${file.name}".`);
      await queryClient.invalidateQueries({ queryKey: ["workspace-media", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to upload media.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleConnectDrive = async () => {
    if (!driveQuery.data?.configured) {
      setDriveSetupModalOpen(true);
      return;
    }
    try {
      const authUrl = await createDriveConnectUrlApi(workspaceId);
      window.location.assign(authUrl);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Unable to start Google Drive OAuth.",
      );
    }
  };

  const handleDisconnectDrive = async () => {
    try {
      await disconnectDriveApi(workspaceId);
      setDisconnectModalOpen(false);
      toast.success("Google Drive disconnected.");
      await queryClient.invalidateQueries({ queryKey: ["drive-status", workspaceId] });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to disconnect Google Drive.",
      );
    }
  };

  const confirmDeleteAsset = async () => {
    if (!assetToDelete) return;
    try {
      await deleteWorkspaceMediaApi(workspaceId, assetToDelete.id);
      toast.success(`Deleted "${assetToDelete.name}".`);
      setAssetToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-media", workspaceId] });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete media.");
    }
  };

  const drive = driveQuery.data;
  const assets = mediaQuery.data ?? [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Create & Plan"
        title="Media Library"
        description="Private workspace media archive. Files are never shared publicly by default."
        badge={
          <Badge variant={drive?.connected ? "success" : "warning"}>
            {drive?.connected
              ? "Google Drive Connected"
              : drive?.status === "revoked"
                ? "Drive Reconnect Required"
                : "Google Drive: Not Connected"}
          </Badge>
        }
        actions={
          <>
            {canEdit ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime"
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                  id="media-upload-input"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload />
                  <span>{uploading ? "Uploading..." : "Upload Media"}</span>
                </Button>
              </>
            ) : null}

            <div className="inline-flex rounded-lg border bg-card p-1">
              <Button
                type="button"
                size="icon"
                variant={layout === "grid" ? "default" : "ghost"}
                onClick={() => setLayout("grid")}
                aria-label="Grid view"
                className="h-7 w-7"
              >
                <Grid className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant={layout === "list" ? "default" : "ghost"}
                onClick={() => setLayout("list")}
                aria-label="List view"
                className="h-7 w-7"
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </>
        }
      />

      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Cloud className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-sm font-semibold">Google Drive Archive</div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {drive?.connected
                  ? `Connected as ${drive.accountEmail ?? "Google user"} · Folder: ${drive.rootFolderName ?? "SocialMax"}`
                  : drive?.configured
                    ? "Connect Google Drive to archive uploads in your private SocialMax folder."
                    : "Configure Google Drive OAuth credentials in Settings to archive uploads directly to Drive."}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Files remain private by default.</span>
              </div>
            </div>
          </div>

          {canManageDrive ? (
            <div className="flex flex-wrap gap-2">
              {drive?.connected ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDisconnectModalOpen(true)}
                  className="text-destructive hover:text-destructive"
                >
                  Disconnect Drive
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleConnectDrive()}
                >
                  {drive?.configured ? "Connect Google Drive" : "Drive Setup Checklist"}
                </Button>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search media by filename..."
            className="pl-9"
          />
        </div>

        <Select value={mimeFilter} onValueChange={setMimeFilter}>
          <SelectTrigger aria-label="Filter by media type" className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="image/">Images</SelectItem>
            <SelectItem value="video/">Videos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mediaQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-2 h-4 w-28" />
            </Card>
          ))}
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" />}
          title="No media assets in this workspace"
          description="Upload an image (JPEG, PNG, WebP, GIF) or video (MP4, MOV) up to 50 MB."
        />
      ) : layout === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <Card key={asset.id} className="flex flex-col overflow-hidden">
              <div className="flex h-36 flex-col items-center justify-center gap-2 border-b bg-muted/35 px-4 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border bg-card text-primary shadow-2xs">
                  <HardDrive className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {asset.mimeType} · {formatBytes(asset.sizeBytes)}
                </span>
              </div>
              <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div className="min-w-0 space-y-2">
                  <h2 className="truncate text-sm font-medium">{asset.name}</h2>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{asset.provider}</Badge>
                    <Badge variant="accent">{asset.source}</Badge>
                    {asset.isPrivate ? <Badge variant="outline">Private</Badge> : null}
                  </div>
                </div>

                {canEdit ? (
                  <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                      <Link to="/composer" state={{ initialMediaIds: [asset.id] }}>
                        <PenSquare className="h-3.5 w-3.5" />
                        <span>Use in Post</span>
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setAssetToDelete(asset)}
                      aria-label={`Delete ${asset.name}`}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {assets.map((asset) => (
            <Card key={asset.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-4 w-4 shrink-0 text-primary" />
                    <h2 className="truncate text-sm font-medium">{asset.name}</h2>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span>
                      {asset.mimeType} · {formatBytes(asset.sizeBytes)}
                    </span>
                    <Badge variant="secondary">{asset.provider}</Badge>
                    <Badge variant="accent">{asset.source}</Badge>
                    {asset.isPrivate ? <Badge variant="outline">Private</Badge> : null}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {canEdit ? (
                    <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                      <Link to="/composer" state={{ initialMediaIds: [asset.id] }}>
                        <PenSquare className="h-3.5 w-3.5" />
                        <span>Use in Post</span>
                      </Link>
                    </Button>
                  ) : null}
                  {canEdit ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setAssetToDelete(asset)}
                      aria-label={`Delete ${asset.name}`}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={driveSetupModalOpen} onOpenChange={setDriveSetupModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Google Drive OAuth Setup</DialogTitle>
            <DialogDescription>
              Configure Google Drive OAuth credentials in Workspace Settings to enable Drive
              uploads.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              SocialMax requests the narrowest suitable scope:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                https://www.googleapis.com/auth/drive.file
              </code>
              .
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "GOOGLE_CLIENT_ID",
                "GOOGLE_CLIENT_SECRET",
                "GOOGLE_REDIRECT_URI",
                "GOOGLE_DRIVE_ROOT_FOLDER_ID (optional)",
              ].map((key) => (
                <code key={key} className="rounded-md border bg-muted px-2 py-1 text-xs">
                  {key}
                </code>
              ))}
            </div>
            <DialogFooter>
              <Button asChild size="sm" onClick={() => setDriveSetupModalOpen(false)}>
                <Link to="/settings">Open Settings</Link>
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Google Drive?</DialogTitle>
            <DialogDescription>
              Existing MediaAsset metadata stays in MongoDB, but new Drive uploads will be disabled
              until reconnected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDisconnectModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDisconnectDrive()}
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(assetToDelete)}
        onOpenChange={(open) => (!open ? setAssetToDelete(null) : undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Media Asset?</DialogTitle>
            <DialogDescription>
              This will permanently remove &ldquo;{assetToDelete?.name ?? ""}&rdquo; from storage
              and your workspace library.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssetToDelete(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmDeleteAsset()}>
              Delete Asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
