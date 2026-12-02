import type { MediaAssetSummary } from "@socialmax/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Cloud,
  FolderOpen,
  Grid,
  HardDrive,
  List,
  Lock,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { EmptyState } from "../../components/ui/EmptyState";
import { ModalDialog } from "../../components/ui/ModalDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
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
  const [mimeFilter, setMimeFilter] = useState("");
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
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
        mimeType: mimeFilter || undefined,
      }),
    enabled: Boolean(workspaceId),
  });

  if (!workspaceId) {
    return (
      <EmptyState
        icon={FolderOpen}
        title="No active workspace"
        description="Select or create a workspace to manage media."
      />
    );
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError(null);
    setUploading(true);
    try {
      await uploadWorkspaceMediaApi(workspaceId, file);
      await queryClient.invalidateQueries({ queryKey: ["workspace-media", workspaceId] });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Failed to upload media.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleConnectDrive = async () => {
    setActionError(null);
    if (!driveQuery.data?.configured) {
      setDriveSetupModalOpen(true);
      return;
    }
    try {
      const authUrl = await createDriveConnectUrlApi(workspaceId);
      window.location.assign(authUrl);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : "Unable to start Google Drive OAuth.",
      );
    }
  };

  const handleDisconnectDrive = async () => {
    setActionError(null);
    try {
      await disconnectDriveApi(workspaceId);
      setDisconnectModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["drive-status", workspaceId] });
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : "Failed to disconnect Google Drive.",
      );
    }
  };

  const confirmDeleteAsset = async () => {
    if (!assetToDelete) return;
    setActionError(null);
    try {
      await deleteWorkspaceMediaApi(workspaceId, assetToDelete.id);
      setAssetToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ["workspace-media", workspaceId] });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Failed to delete media.");
    }
  };

  const drive = driveQuery.data;
  const assets = mediaQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Media Library
            </h1>
            <StatusBadge tone={drive?.connected ? "success" : "warning"}>
              {drive?.connected
                ? "Google Drive Connected"
                : drive?.status === "revoked"
                  ? "Drive Reconnect Required"
                  : "Google Drive: Not Connected"}
            </StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Private workspace media archive. Files are never shared publicly by default.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {uploading ? "Uploading..." : "Upload Media"}
              </button>
            </>
          ) : null}

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setLayout("grid")}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 ${
                layout === "grid" ? "bg-indigo-600 text-white" : "text-slate-500"
              }`}
            >
              <Grid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("list")}
              aria-label="List view"
              className={`rounded-lg p-1.5 ${
                layout === "list" ? "bg-indigo-600 text-white" : "text-slate-500"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Google Drive Archive
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {drive?.connected
                ? `Connected as ${drive.accountEmail ?? "Google user"} • Folder: ${drive.rootFolderName ?? "SocialMax"}`
                : drive?.configured
                  ? "Connect Google Drive to archive uploads in your private SocialMax folder."
                  : "Google OAuth credentials are not configured; uploads in local dev use private local_demo storage."}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>
                Files remain private. Platforms requiring public URLs use a separate delivery
                adapter (Cloudinary/S3).
              </span>
            </div>
          </div>
        </div>

        {canManageDrive ? (
          <div className="flex flex-wrap gap-2">
            {drive?.connected ? (
              <button
                type="button"
                onClick={() => setDisconnectModalOpen(true)}
                className="rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
              >
                Disconnect Drive
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleConnectDrive()}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {drive?.configured ? "Connect Google Drive" : "Drive Setup Checklist"}
              </button>
            )}
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-56 max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search media by filename..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <select
          aria-label="Filter by media type"
          value={mimeFilter}
          onChange={(e) => setMimeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="">All types</option>
          <option value="image/">Images</option>
          <option value="video/">Videos</option>
        </select>
      </div>

      {mediaQuery.isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading workspace media...
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No media assets in this workspace"
          description="Upload an image (JPEG, PNG, WebP, GIF) or video (MP4, MOV) up to 50 MB."
        />
      ) : (
        <div
          className={layout === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2.5"}
        >
          {assets.map((asset) => (
            <article
              key={asset.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {asset.name}
                  </h2>
                </div>
                <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {asset.mimeType} • {formatBytes(asset.sizeBytes)}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge tone="neutral">{asset.provider}</StatusBadge>
                  <StatusBadge tone="indigo">{asset.source}</StatusBadge>
                  {asset.isPrivate ? <StatusBadge tone="neutral">Private</StatusBadge> : null}
                </div>
              </div>

              {canEdit ? (
                <button
                  type="button"
                  onClick={() => setAssetToDelete(asset)}
                  aria-label={`Delete ${asset.name}`}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        open={driveSetupModalOpen}
        onClose={() => setDriveSetupModalOpen(false)}
        title="Google Drive OAuth Setup Checklist"
        description="Configure these server environment variables in .env to enable live Google Drive uploads."
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            SocialMax requests the narrowest suitable scope:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              https://www.googleapis.com/auth/drive.file
            </code>{" "}
            (access only to files created/opened by SocialMax).
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              "GOOGLE_CLIENT_ID",
              "GOOGLE_CLIENT_SECRET",
              "GOOGLE_REDIRECT_URI",
              "GOOGLE_DRIVE_ROOT_FOLDER_ID (optional)",
            ].map((key) => (
              <code
                key={key}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {key}
              </code>
            ))}
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={disconnectModalOpen}
        onClose={() => setDisconnectModalOpen(false)}
        title="Disconnect Google Drive?"
        description="Existing MediaAsset metadata stays in MongoDB, but new uploads and Drive deletions will be disabled until reconnected."
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setDisconnectModalOpen(false)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDisconnectDrive()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Disconnect
          </button>
        </div>
      </ModalDialog>

      <ModalDialog
        open={Boolean(assetToDelete)}
        onClose={() => setAssetToDelete(null)}
        title="Delete Media Asset?"
        description={`This will permanently remove "${assetToDelete?.name ?? ""}" from storage and your workspace library.`}
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setAssetToDelete(null)}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmDeleteAsset()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700"
          >
            Delete Asset
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
