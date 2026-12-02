import type { DriveConnectionStatus, MediaAssetSummary } from "@socialmax/shared";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import { MediaAssetModel, type MediaAssetDocument } from "../../models/MediaAsset.js";
import { OAuthStateModel } from "../../models/OAuthState.js";
import {
  StorageConnectionModel,
  type StorageConnectionDocument,
} from "../../models/StorageConnection.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import {
  buildGoogleDriveAuthUrl,
  exchangeGoogleDriveCode,
  fetchGoogleUserEmail,
  findOrCreateDriveFolder,
  GOOGLE_DRIVE_SCOPES,
  GoogleDriveStorageProvider,
  isGoogleDriveConfigured,
  refreshGoogleDriveAccessToken,
} from "../../providers/storage/googleDriveProvider.js";
import { LocalDevStorageProvider } from "../../providers/storage/localDevStorageProvider.js";
import { recordAuditLog } from "../../utils/audit.js";
import { generateOpaqueToken } from "../../utils/crypto.js";
import { validateUploadedMediaFile } from "../../utils/fileSafety.js";
import { decryptSecret, encryptSecret } from "../../utils/tokenEncryption.js";
import { resolveWorkspaceIntegrationConfig } from "../workspaces/integrationConfig.service.js";

export function toMediaAssetSummary(doc: MediaAssetDocument): MediaAssetSummary {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    createdBy: String(doc.createdBy),
    provider: doc.provider,
    providerFileId: doc.providerFileId,
    name: doc.name,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    width: doc.width,
    height: doc.height,
    durationSeconds: doc.durationSeconds,
    thumbnailUrl: doc.thumbnailUrl,
    deliveryUrl: doc.deliveryUrl,
    folderId: doc.folderId,
    folderName: doc.folderName,
    source: doc.source,
    isPrivate: doc.isPrivate,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function getDriveConnectionStatus(
  workspaceId: string,
): Promise<DriveConnectionStatus> {
  const wsCfg = await resolveWorkspaceIntegrationConfig(workspaceId);
  const configured = isGoogleDriveConfigured(wsCfg.googleDrive);
  const conn = await StorageConnectionModel.findOne({ workspaceId, provider: "google_drive" });

  if (!conn) {
    return {
      configured,
      connected: false,
      status: configured ? "disconnected" : "not_configured",
      accountEmail: null,
      rootFolderId: null,
      rootFolderName: null,
      requestedScopes: [...GOOGLE_DRIVE_SCOPES],
      lastError: null,
    };
  }

  return {
    configured,
    connected: conn.status === "connected",
    status: conn.status,
    accountEmail: conn.accountEmail,
    rootFolderId: conn.rootFolderId,
    rootFolderName: conn.rootFolderName,
    requestedScopes: conn.grantedScopes.length > 0 ? conn.grantedScopes : [...GOOGLE_DRIVE_SCOPES],
    lastError: conn.lastError,
  };
}

export async function createGoogleDriveConnectUrl(
  workspaceId: string,
  userId: string,
): Promise<string> {
  const wsCfg = await resolveWorkspaceIntegrationConfig(workspaceId);
  const state = generateOpaqueToken(24);
  await OAuthStateModel.create({
    state,
    provider: "google_drive",
    workspaceId,
    userId,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  return buildGoogleDriveAuthUrl(state, wsCfg.googleDrive);
}

export async function completeGoogleDriveCallback(
  code: string,
  state: string,
): Promise<{ workspaceId: string }> {
  const stateDoc = await OAuthStateModel.findOneAndDelete({
    state,
    provider: "google_drive",
    expiresAt: { $gt: new Date() },
  });

  if (!stateDoc) {
    throw new AppError(400, "INVALID_OAUTH_STATE", "OAuth state is invalid or has expired.");
  }

  const wsCfg = await resolveWorkspaceIntegrationConfig(String(stateDoc.workspaceId));
  const tokens = await exchangeGoogleDriveCode(code, fetch, wsCfg.googleDrive);
  const email = await fetchGoogleUserEmail(tokens.access_token);
  const workspace = await WorkspaceModel.findById(stateDoc.workspaceId);

  let rootFolderId = wsCfg.googleDrive.rootFolderId || null;
  let rootFolderName: string | null = null;

  if (!rootFolderId) {
    const appFolder = await findOrCreateDriveFolder(tokens.access_token, "SocialMax", null);
    const wsFolder = await findOrCreateDriveFolder(
      tokens.access_token,
      workspace?.name ?? "Workspace",
      appFolder.id,
    );
    rootFolderId = wsFolder.id;
    rootFolderName = `SocialMax/${wsFolder.name}`;
  } else {
    rootFolderName = "Configured Root Folder";
  }

  const existing = await StorageConnectionModel.findOne({
    workspaceId: stateDoc.workspaceId,
    provider: "google_drive",
  });

  const encryptedAccessToken = encryptSecret(tokens.access_token);
  const encryptedRefreshToken = tokens.refresh_token
    ? encryptSecret(tokens.refresh_token)
    : (existing?.encryptedRefreshToken ?? null);

  await StorageConnectionModel.findOneAndUpdate(
    { workspaceId: stateDoc.workspaceId, provider: "google_drive" },
    {
      $set: {
        connectedByUserId: stateDoc.userId,
        status: "connected",
        accountEmail: email,
        encryptedAccessToken,
        encryptedRefreshToken,
        tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        grantedScopes: tokens.scope ? tokens.scope.split(" ") : [...GOOGLE_DRIVE_SCOPES],
        rootFolderId,
        rootFolderName,
        lastError: null,
      },
    },
    { upsert: true, new: true },
  );

  await recordAuditLog({
    workspaceId: stateDoc.workspaceId,
    actorUserId: stateDoc.userId,
    action: "integration.google_drive_connected",
    resourceType: "storage_connection",
    resourceId: String(stateDoc.workspaceId),
    metadata: { accountEmail: email },
  });

  return { workspaceId: String(stateDoc.workspaceId) };
}

async function getValidDriveAccessToken(conn: StorageConnectionDocument): Promise<string> {
  const expiresSoon =
    conn.tokenExpiresAt && conn.tokenExpiresAt.getTime() <= Date.now() + 60 * 1000;

  if (!expiresSoon) {
    return decryptSecret(conn.encryptedAccessToken);
  }

  if (!conn.encryptedRefreshToken) {
    conn.status = "revoked";
    conn.lastError = "Access token expired and no refresh token is available. Please reconnect.";
    await conn.save();
    throw new AppError(401, "GOOGLE_TOKEN_REVOKED", conn.lastError);
  }

  try {
    const wsCfg = await resolveWorkspaceIntegrationConfig(String(conn.workspaceId));
    const refreshToken = decryptSecret(conn.encryptedRefreshToken);
    const refreshed = await refreshGoogleDriveAccessToken(refreshToken, fetch, wsCfg.googleDrive);
    conn.encryptedAccessToken = encryptSecret(refreshed.access_token);
    conn.tokenExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000);
    conn.status = "connected";
    conn.lastError = null;
    await conn.save();
    return refreshed.access_token;
  } catch (err) {
    conn.status = "revoked";
    conn.lastError = err instanceof Error ? err.message : "Failed to refresh Google Drive token.";
    await conn.save();
    throw err;
  }
}

export async function disconnectGoogleDrive(
  workspaceId: string,
  actorUserId: string,
): Promise<void> {
  await StorageConnectionModel.deleteOne({ workspaceId, provider: "google_drive" });
  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "integration.google_drive_disconnected",
    resourceType: "storage_connection",
    resourceId: workspaceId,
  });
}

export async function listWorkspaceMedia(
  workspaceId: string,
  filter?: { q?: string; mimeType?: string },
): Promise<MediaAssetSummary[]> {
  const query: Record<string, unknown> = { workspaceId };
  if (filter?.q?.trim()) {
    const escaped = filter.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.name = { $regex: escaped, $options: "i" };
  }
  if (filter?.mimeType?.trim()) {
    query.mimeType = { $regex: `^${filter.mimeType.trim()}` };
  }

  const assets = await MediaAssetModel.find(query).sort({ createdAt: -1 }).limit(100);
  return assets.map(toMediaAssetSummary);
}

export async function uploadWorkspaceMedia(
  workspaceId: string,
  userId: string,
  file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
  options?: { folderName?: string },
): Promise<MediaAssetSummary> {
  const validated = await validateUploadedMediaFile(file);

  const driveConn = await StorageConnectionModel.findOne({
    workspaceId,
    provider: "google_drive",
    status: "connected",
  });

  if (driveConn) {
    const accessToken = await getValidDriveAccessToken(driveConn);
    const driveProvider = new GoogleDriveStorageProvider(accessToken);
    const uploaded = await driveProvider.upload({
      workspaceId,
      buffer: file.buffer,
      fileName: validated.safeDisplayName,
      mimeType: validated.mimeType,
      folderId: driveConn.rootFolderId,
    });

    const asset = await MediaAssetModel.create({
      workspaceId,
      createdBy: userId,
      provider: uploaded.provider,
      providerFileId: uploaded.providerFileId,
      name: uploaded.name,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
      thumbnailUrl: uploaded.thumbnailUrl,
      deliveryUrl: uploaded.deliveryUrl,
      folderId: uploaded.folderId,
      folderName: driveConn.rootFolderName ?? options?.folderName ?? "SocialMax",
      source: "upload",
      isPrivate: true,
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: userId,
      action: "media.uploaded",
      resourceType: "media_asset",
      resourceId: String(asset._id),
      metadata: { provider: "google_drive", mimeType: asset.mimeType, sizeBytes: asset.sizeBytes },
    });

    return toMediaAssetSummary(asset);
  }

  if (env.NODE_ENV === "production") {
    throw new AppError(
      400,
      "STORAGE_NOT_CONNECTED",
      "Connect Google Drive before uploading media in production.",
    );
  }

  const localProvider = new LocalDevStorageProvider();
  const uploaded = await localProvider.upload({
    workspaceId,
    buffer: file.buffer,
    fileName: validated.randomStorageName,
    mimeType: validated.mimeType,
  });

  const asset = await MediaAssetModel.create({
    workspaceId,
    createdBy: userId,
    provider: "local_demo",
    providerFileId: uploaded.providerFileId,
    name: validated.safeDisplayName,
    mimeType: validated.mimeType,
    sizeBytes: file.size,
    thumbnailUrl: null,
    deliveryUrl: null,
    folderId: null,
    folderName: options?.folderName ?? "Local Dev Archive",
    source: "upload",
    isPrivate: true,
  });

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "media.uploaded",
    resourceType: "media_asset",
    resourceId: String(asset._id),
    metadata: { provider: "local_demo", mimeType: asset.mimeType, sizeBytes: asset.sizeBytes },
  });

  return toMediaAssetSummary(asset);
}

export async function deleteWorkspaceMedia(
  workspaceId: string,
  mediaId: string,
  actorUserId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(mediaId)) {
    throw new AppError(400, "INVALID_MEDIA_ID", "Invalid media asset ID.");
  }

  const asset = await MediaAssetModel.findOne({ _id: mediaId, workspaceId });
  if (!asset) {
    throw new AppError(404, "MEDIA_NOT_FOUND", "Media asset not found in this workspace.");
  }

  if (asset.provider === "google_drive") {
    const driveConn = await StorageConnectionModel.findOne({
      workspaceId,
      provider: "google_drive",
      status: "connected",
    });
    if (driveConn) {
      const accessToken = await getValidDriveAccessToken(driveConn);
      const driveProvider = new GoogleDriveStorageProvider(accessToken);
      await driveProvider.delete(asset.providerFileId);
    }
  } else if (asset.provider === "local_demo") {
    const localProvider = new LocalDevStorageProvider();
    await localProvider.delete(asset.providerFileId);
  }

  await MediaAssetModel.deleteOne({ _id: asset._id, workspaceId });

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "media.deleted",
    resourceType: "media_asset",
    resourceId: String(asset._id),
    metadata: { provider: asset.provider, name: asset.name },
  });
}
