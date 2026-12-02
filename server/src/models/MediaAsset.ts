import { STORAGE_PROVIDERS, type StorageProviderType } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface MediaAssetDocument extends Document {
  workspaceId: Types.ObjectId;
  createdBy: Types.ObjectId;
  provider: StorageProviderType;
  providerFileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  deliveryUrl: string | null;
  folderId: string | null;
  folderName: string | null;
  source: "upload" | "ai_generated" | "import";
  isPrivate: boolean;
  generationMetadata: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

const mediaAssetSchema = new Schema<MediaAssetDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: {
      type: String,
      enum: STORAGE_PROVIDERS,
      required: true,
    },
    providerFileId: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    durationSeconds: { type: Number, default: null },
    thumbnailUrl: { type: String, default: null },
    deliveryUrl: { type: String, default: null },
    folderId: { type: String, default: null },
    folderName: { type: String, default: null },
    source: {
      type: String,
      enum: ["upload", "ai_generated", "import"],
      required: true,
      default: "upload",
    },
    isPrivate: {
      type: Boolean,
      required: true,
      default: true,
    },
    generationMetadata: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true },
);

mediaAssetSchema.index({ workspaceId: 1, createdAt: -1 });

export const MediaAssetModel: Model<MediaAssetDocument> =
  mongoose.models.MediaAsset ?? mongoose.model<MediaAssetDocument>("MediaAsset", mediaAssetSchema);
