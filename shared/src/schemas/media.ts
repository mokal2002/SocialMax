import { z } from "zod";
import { STORAGE_PROVIDERS } from "../constants.js";

export const MediaSourceSchema = z.enum(["upload", "ai_generated", "import"]);
export type MediaSource = z.infer<typeof MediaSourceSchema>;

export const MediaAssetSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  createdBy: z.string(),
  provider: z.enum(STORAGE_PROVIDERS),
  providerFileId: z.string(),
  name: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  durationSeconds: z.number().nullable(),
  thumbnailUrl: z.string().nullable(),
  deliveryUrl: z.string().nullable(),
  folderId: z.string().nullable(),
  folderName: z.string().nullable(),
  source: MediaSourceSchema,
  isPrivate: z.boolean(),
  createdAt: z.string(),
});
export type MediaAssetSummary = z.infer<typeof MediaAssetSummarySchema>;

export const DriveConnectionStatusSchema = z.object({
  configured: z.boolean(),
  connected: z.boolean(),
  status: z.enum(["not_configured", "disconnected", "connected", "revoked"]),
  accountEmail: z.string().nullable(),
  rootFolderId: z.string().nullable(),
  rootFolderName: z.string().nullable(),
  requestedScopes: z.array(z.string()),
  lastError: z.string().nullable(),
});
export type DriveConnectionStatus = z.infer<typeof DriveConnectionStatusSchema>;
