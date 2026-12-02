import mongoose, { Schema, type InferSchemaType } from "mongoose";

const workspaceIntegrationConfigSchema = new Schema(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      unique: true,
      index: true,
    },
    geminiTextModel: { type: String, default: "" },
    openaiTextModel: { type: String, default: "" },
    encryptedGeminiApiKey: { type: String, default: null },
    geminiApiKeyHint: { type: String, default: null },
    encryptedOpenaiApiKey: { type: String, default: null },
    openaiApiKeyHint: { type: String, default: null },

    googleClientId: { type: String, default: "" },
    encryptedGoogleClientSecret: { type: String, default: null },
    googleClientSecretHint: { type: String, default: null },
    googleRedirectUri: { type: String, default: "" },
    googleDriveRootFolderId: { type: String, default: "" },

    metaAppId: { type: String, default: "" },
    encryptedMetaAppSecret: { type: String, default: null },
    metaAppSecretHint: { type: String, default: null },
    metaRedirectUri: { type: String, default: "" },

    linkedinClientId: { type: String, default: "" },
    encryptedLinkedinClientSecret: { type: String, default: null },
    linkedinClientSecretHint: { type: String, default: null },
    linkedinRedirectUri: { type: String, default: "" },

    youtubeClientId: { type: String, default: "" },
    encryptedYoutubeClientSecret: { type: String, default: null },
    youtubeClientSecretHint: { type: String, default: null },
    youtubeRedirectUri: { type: String, default: "" },
  },
  { timestamps: true },
);

export type WorkspaceIntegrationConfigDocument = InferSchemaType<
  typeof workspaceIntegrationConfigSchema
> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const WorkspaceIntegrationConfigModel = mongoose.model(
  "WorkspaceIntegrationConfig",
  workspaceIntegrationConfigSchema,
);
