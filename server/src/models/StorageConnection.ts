import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface StorageConnectionDocument extends Document {
  workspaceId: Types.ObjectId;
  provider: "google_drive";
  connectedByUserId: Types.ObjectId;
  status: "connected" | "revoked";
  accountEmail: string | null;
  encryptedAccessToken: string;
  encryptedRefreshToken: string | null;
  tokenExpiresAt: Date | null;
  grantedScopes: string[];
  rootFolderId: string | null;
  rootFolderName: string | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const storageConnectionSchema = new Schema<StorageConnectionDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    provider: {
      type: String,
      enum: ["google_drive"],
      required: true,
      default: "google_drive",
    },
    connectedByUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["connected", "revoked"],
      required: true,
      default: "connected",
    },
    accountEmail: {
      type: String,
      default: null,
    },
    encryptedAccessToken: {
      type: String,
      required: true,
    },
    encryptedRefreshToken: {
      type: String,
      default: null,
    },
    tokenExpiresAt: {
      type: Date,
      default: null,
    },
    grantedScopes: {
      type: [String],
      default: [],
    },
    rootFolderId: {
      type: String,
      default: null,
    },
    rootFolderName: {
      type: String,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

storageConnectionSchema.index({ workspaceId: 1, provider: 1 }, { unique: true });

export const StorageConnectionModel: Model<StorageConnectionDocument> =
  mongoose.models.StorageConnection ??
  mongoose.model<StorageConnectionDocument>("StorageConnection", storageConnectionSchema);
