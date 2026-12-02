import { z } from "zod";

const optionalTrimmedString = z.string().trim().max(500).optional();
const optionalSecretInput = z.string().trim().max(500).nullable().optional();
const optionalUrlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/.+/.test(v), {
    message: "Must be a valid http:// or https:// URL",
  })
  .optional();

export const UpdateWorkspaceIntegrationsConfigSchema = z.object({
  geminiApiKey: optionalSecretInput,
  geminiTextModel: optionalTrimmedString,
  openaiApiKey: optionalSecretInput,
  openaiTextModel: optionalTrimmedString,

  googleClientId: optionalTrimmedString,
  googleClientSecret: optionalSecretInput,
  googleRedirectUri: optionalUrlOrEmpty,
  googleDriveRootFolderId: optionalTrimmedString,

  metaAppId: optionalTrimmedString,
  metaAppSecret: optionalSecretInput,
  metaRedirectUri: optionalUrlOrEmpty,

  linkedinClientId: optionalTrimmedString,
  linkedinClientSecret: optionalSecretInput,
  linkedinRedirectUri: optionalUrlOrEmpty,

  youtubeClientId: optionalTrimmedString,
  youtubeClientSecret: optionalSecretInput,
  youtubeRedirectUri: optionalUrlOrEmpty,
});

export type UpdateWorkspaceIntegrationsConfigInput = z.infer<
  typeof UpdateWorkspaceIntegrationsConfigSchema
>;

export interface SecretFieldStatus {
  configured: boolean;
  source: "workspace" | "env" | "none";
  hint: string | null;
}

export interface WorkspaceIntegrationsConfigSummary {
  workspaceId: string;
  ai: {
    geminiApiKey: SecretFieldStatus;
    geminiTextModel: string;
    openaiApiKey: SecretFieldStatus;
    openaiTextModel: string;
  };
  googleDrive: {
    configured: boolean;
    clientId: string;
    clientSecret: SecretFieldStatus;
    redirectUri: string;
    rootFolderId: string;
  };
  meta: {
    configured: boolean;
    appId: string;
    appSecret: SecretFieldStatus;
    redirectUri: string;
  };
  linkedin: {
    configured: boolean;
    clientId: string;
    clientSecret: SecretFieldStatus;
    redirectUri: string;
  };
  youtube: {
    configured: boolean;
    clientId: string;
    clientSecret: SecretFieldStatus;
    redirectUri: string;
  };
  updatedAt: string | null;
}
