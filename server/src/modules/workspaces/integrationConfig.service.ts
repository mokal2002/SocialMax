import type {
  SecretFieldStatus,
  UpdateWorkspaceIntegrationsConfigInput,
  WorkspaceIntegrationsConfigSummary,
} from "@socialmax/shared";
import { env } from "../../config/env.js";
import {
  WorkspaceIntegrationConfigModel,
  type WorkspaceIntegrationConfigDocument,
} from "../../models/WorkspaceIntegrationConfig.js";
import { recordAuditLog } from "../../utils/audit.js";
import { decryptSecret, encryptSecret } from "../../utils/tokenEncryption.js";

export interface ResolvedWorkspaceIntegrationConfig {
  ai: {
    geminiApiKey: string;
    geminiTextModel: string;
    openaiApiKey: string;
    openaiTextModel: string;
  };
  googleDrive: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    rootFolderId: string;
  };
  meta: {
    appId: string;
    appSecret: string;
    redirectUri: string;
  };
  linkedin: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  };
  youtube: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  };
}

function makeHint(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 4) return "••••";
  return `••••${trimmed.slice(-4)}`;
}

function safeDecrypt(payload: string | null | undefined): string {
  if (!payload) return "";
  try {
    return decryptSecret(payload);
  } catch {
    return "";
  }
}

function buildSecretStatus(
  workspaceHint: string | null | undefined,
  hasWorkspaceSecret: boolean,
  envValue: string,
): SecretFieldStatus {
  if (hasWorkspaceSecret) {
    return {
      configured: true,
      source: "workspace",
      hint: workspaceHint ?? "••••",
    };
  }
  if (envValue.trim().length > 0) {
    return {
      configured: true,
      source: "env",
      hint: makeHint(envValue),
    };
  }
  return {
    configured: false,
    source: "none",
    hint: null,
  };
}

function toSummary(
  workspaceId: string,
  doc: WorkspaceIntegrationConfigDocument | null,
): WorkspaceIntegrationsConfigSummary {
  const geminiApiKey = buildSecretStatus(
    doc?.geminiApiKeyHint,
    Boolean(doc?.encryptedGeminiApiKey),
    env.GEMINI_API_KEY,
  );
  const openaiApiKey = buildSecretStatus(
    doc?.openaiApiKeyHint,
    Boolean(doc?.encryptedOpenaiApiKey),
    env.OPENAI_API_KEY,
  );

  const googleClientId = doc?.googleClientId?.trim() || env.GOOGLE_CLIENT_ID;
  const googleClientSecret = buildSecretStatus(
    doc?.googleClientSecretHint,
    Boolean(doc?.encryptedGoogleClientSecret),
    env.GOOGLE_CLIENT_SECRET,
  );
  const googleRedirectUri = doc?.googleRedirectUri?.trim() || env.GOOGLE_REDIRECT_URI;

  const metaAppId = doc?.metaAppId?.trim() || env.META_APP_ID;
  const metaAppSecret = buildSecretStatus(
    doc?.metaAppSecretHint,
    Boolean(doc?.encryptedMetaAppSecret),
    env.META_APP_SECRET,
  );
  const metaRedirectUri = doc?.metaRedirectUri?.trim() || env.META_REDIRECT_URI;

  const linkedinClientId = doc?.linkedinClientId?.trim() || env.LINKEDIN_CLIENT_ID;
  const linkedinClientSecret = buildSecretStatus(
    doc?.linkedinClientSecretHint,
    Boolean(doc?.encryptedLinkedinClientSecret),
    env.LINKEDIN_CLIENT_SECRET,
  );
  const linkedinRedirectUri = doc?.linkedinRedirectUri?.trim() || env.LINKEDIN_REDIRECT_URI;

  const youtubeClientId = doc?.youtubeClientId?.trim() || env.GOOGLE_YOUTUBE_CLIENT_ID;
  const youtubeClientSecret = buildSecretStatus(
    doc?.youtubeClientSecretHint,
    Boolean(doc?.encryptedYoutubeClientSecret),
    env.GOOGLE_YOUTUBE_CLIENT_SECRET,
  );
  const youtubeRedirectUri = doc?.youtubeRedirectUri?.trim() || env.YOUTUBE_REDIRECT_URI;

  return {
    workspaceId,
    ai: {
      geminiApiKey,
      geminiTextModel: doc?.geminiTextModel?.trim() || env.GEMINI_TEXT_MODEL,
      openaiApiKey,
      openaiTextModel: doc?.openaiTextModel?.trim() || env.OPENAI_TEXT_MODEL,
    },
    googleDrive: {
      configured: Boolean(googleClientId && googleClientSecret.configured && googleRedirectUri),
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      redirectUri: googleRedirectUri,
      rootFolderId: doc?.googleDriveRootFolderId?.trim() || env.GOOGLE_DRIVE_ROOT_FOLDER_ID,
    },
    meta: {
      configured: Boolean(metaAppId && metaAppSecret.configured && metaRedirectUri),
      appId: metaAppId,
      appSecret: metaAppSecret,
      redirectUri: metaRedirectUri,
    },
    linkedin: {
      configured: Boolean(
        linkedinClientId && linkedinClientSecret.configured && linkedinRedirectUri,
      ),
      clientId: linkedinClientId,
      clientSecret: linkedinClientSecret,
      redirectUri: linkedinRedirectUri,
    },
    youtube: {
      configured: Boolean(youtubeClientId && youtubeClientSecret.configured && youtubeRedirectUri),
      clientId: youtubeClientId,
      clientSecret: youtubeClientSecret,
      redirectUri: youtubeRedirectUri,
    },
    updatedAt: doc?.updatedAt ? doc.updatedAt.toISOString() : null,
  };
}

export async function getWorkspaceIntegrationsConfigSummary(
  workspaceId: string,
): Promise<WorkspaceIntegrationsConfigSummary> {
  const doc = await WorkspaceIntegrationConfigModel.findOne({ workspaceId });
  return toSummary(workspaceId, doc);
}

export async function resolveWorkspaceIntegrationConfig(
  workspaceId: string,
): Promise<ResolvedWorkspaceIntegrationConfig> {
  const doc = await WorkspaceIntegrationConfigModel.findOne({ workspaceId });

  return {
    ai: {
      geminiApiKey: safeDecrypt(doc?.encryptedGeminiApiKey) || env.GEMINI_API_KEY,
      geminiTextModel: doc?.geminiTextModel?.trim() || env.GEMINI_TEXT_MODEL,
      openaiApiKey: safeDecrypt(doc?.encryptedOpenaiApiKey) || env.OPENAI_API_KEY,
      openaiTextModel: doc?.openaiTextModel?.trim() || env.OPENAI_TEXT_MODEL,
    },
    googleDrive: {
      clientId: doc?.googleClientId?.trim() || env.GOOGLE_CLIENT_ID,
      clientSecret: safeDecrypt(doc?.encryptedGoogleClientSecret) || env.GOOGLE_CLIENT_SECRET,
      redirectUri: doc?.googleRedirectUri?.trim() || env.GOOGLE_REDIRECT_URI,
      rootFolderId: doc?.googleDriveRootFolderId?.trim() || env.GOOGLE_DRIVE_ROOT_FOLDER_ID,
    },
    meta: {
      appId: doc?.metaAppId?.trim() || env.META_APP_ID,
      appSecret: safeDecrypt(doc?.encryptedMetaAppSecret) || env.META_APP_SECRET,
      redirectUri: doc?.metaRedirectUri?.trim() || env.META_REDIRECT_URI,
    },
    linkedin: {
      clientId: doc?.linkedinClientId?.trim() || env.LINKEDIN_CLIENT_ID,
      clientSecret: safeDecrypt(doc?.encryptedLinkedinClientSecret) || env.LINKEDIN_CLIENT_SECRET,
      redirectUri: doc?.linkedinRedirectUri?.trim() || env.LINKEDIN_REDIRECT_URI,
    },
    youtube: {
      clientId: doc?.youtubeClientId?.trim() || env.GOOGLE_YOUTUBE_CLIENT_ID,
      clientSecret:
        safeDecrypt(doc?.encryptedYoutubeClientSecret) || env.GOOGLE_YOUTUBE_CLIENT_SECRET,
      redirectUri: doc?.youtubeRedirectUri?.trim() || env.YOUTUBE_REDIRECT_URI,
    },
  };
}

function applySecretUpdate(
  updateSet: Record<string, unknown>,
  encryptedField: string,
  hintField: string,
  value: string | null | undefined,
): void {
  if (value === undefined) return;
  if (value === null || value === "") {
    updateSet[encryptedField] = null;
    updateSet[hintField] = null;
    return;
  }
  updateSet[encryptedField] = encryptSecret(value);
  updateSet[hintField] = makeHint(value);
}

export async function updateWorkspaceIntegrationsConfig(
  workspaceId: string,
  actorUserId: string,
  input: UpdateWorkspaceIntegrationsConfigInput,
): Promise<WorkspaceIntegrationsConfigSummary> {
  const updateSet: Record<string, unknown> = {};

  if (input.geminiTextModel !== undefined) updateSet.geminiTextModel = input.geminiTextModel;
  if (input.openaiTextModel !== undefined) updateSet.openaiTextModel = input.openaiTextModel;
  if (input.googleClientId !== undefined) updateSet.googleClientId = input.googleClientId;
  if (input.googleRedirectUri !== undefined) updateSet.googleRedirectUri = input.googleRedirectUri;
  if (input.googleDriveRootFolderId !== undefined) {
    updateSet.googleDriveRootFolderId = input.googleDriveRootFolderId;
  }
  if (input.metaAppId !== undefined) updateSet.metaAppId = input.metaAppId;
  if (input.metaRedirectUri !== undefined) updateSet.metaRedirectUri = input.metaRedirectUri;
  if (input.linkedinClientId !== undefined) updateSet.linkedinClientId = input.linkedinClientId;
  if (input.linkedinRedirectUri !== undefined) {
    updateSet.linkedinRedirectUri = input.linkedinRedirectUri;
  }
  if (input.youtubeClientId !== undefined) updateSet.youtubeClientId = input.youtubeClientId;
  if (input.youtubeRedirectUri !== undefined)
    updateSet.youtubeRedirectUri = input.youtubeRedirectUri;

  applySecretUpdate(updateSet, "encryptedGeminiApiKey", "geminiApiKeyHint", input.geminiApiKey);
  applySecretUpdate(updateSet, "encryptedOpenaiApiKey", "openaiApiKeyHint", input.openaiApiKey);
  applySecretUpdate(
    updateSet,
    "encryptedGoogleClientSecret",
    "googleClientSecretHint",
    input.googleClientSecret,
  );
  applySecretUpdate(updateSet, "encryptedMetaAppSecret", "metaAppSecretHint", input.metaAppSecret);
  applySecretUpdate(
    updateSet,
    "encryptedLinkedinClientSecret",
    "linkedinClientSecretHint",
    input.linkedinClientSecret,
  );
  applySecretUpdate(
    updateSet,
    "encryptedYoutubeClientSecret",
    "youtubeClientSecretHint",
    input.youtubeClientSecret,
  );

  const doc = await WorkspaceIntegrationConfigModel.findOneAndUpdate(
    { workspaceId },
    { $set: updateSet },
    { new: true, upsert: true },
  );

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "workspace.integrations_config_updated",
    resourceType: "workspace_integration_config",
    resourceId: String(doc._id),
    metadata: {
      updatedFields: Object.keys(input),
    },
  });

  return toSummary(workspaceId, doc);
}
