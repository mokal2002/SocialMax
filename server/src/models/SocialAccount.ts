import { SOCIAL_PROVIDERS, type AccountCapabilities, type SocialProvider } from "@socialmax/shared";
import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface SocialAccountDocument extends Document {
  workspaceId: Types.ObjectId;
  provider: SocialProvider;
  providerAccountId: string;
  displayName: string;
  username: string | null;
  accountType: string;
  avatarUrl: string | null;
  grantedScopes: string[];
  capabilities: AccountCapabilities;
  connectionStatus: "connected" | "expired" | "revoked" | "disconnected";
  lastValidatedAt: Date | null;
  tokenExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const socialAccountSchema = new Schema<SocialAccountDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: SOCIAL_PROVIDERS,
      required: true,
    },
    providerAccountId: {
      type: String,
      required: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    username: { type: String, default: null },
    accountType: { type: String, required: true },
    avatarUrl: { type: String, default: null },
    grantedScopes: { type: [String], default: [] },
    capabilities: { type: Schema.Types.Mixed, required: true },
    connectionStatus: {
      type: String,
      enum: ["connected", "expired", "revoked", "disconnected"],
      required: true,
      default: "connected",
    },
    lastValidatedAt: { type: Date, default: null },
    tokenExpiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

socialAccountSchema.index({ workspaceId: 1, provider: 1, providerAccountId: 1 }, { unique: true });

export const SocialAccountModel: Model<SocialAccountDocument> =
  mongoose.models.SocialAccount ??
  mongoose.model<SocialAccountDocument>("SocialAccount", socialAccountSchema);
