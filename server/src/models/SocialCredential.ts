import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface SocialCredentialDocument extends Document {
  socialAccountId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  encryptedAccessToken: string;
  encryptedRefreshToken: string | null;
  tokenExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const socialCredentialSchema = new Schema<SocialCredentialDocument>(
  {
    socialAccountId: {
      type: Schema.Types.ObjectId,
      ref: "SocialAccount",
      required: true,
      unique: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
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
  },
  { timestamps: true },
);

export const SocialCredentialModel: Model<SocialCredentialDocument> =
  mongoose.models.SocialCredential ??
  mongoose.model<SocialCredentialDocument>("SocialCredential", socialCredentialSchema);
