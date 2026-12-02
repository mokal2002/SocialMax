import { z } from "zod";
import { SOCIAL_PROVIDERS } from "../constants.js";

export const AccountCapabilitiesSchema = z.object({
  textPublishing: z.boolean(),
  imagePublishing: z.boolean(),
  videoPublishing: z.boolean(),
  carouselPublishing: z.boolean(),
  scheduledPublishing: z.boolean(),
  analytics: z.boolean(),
  comments: z.boolean(),
  messages: z.boolean(),
  replies: z.boolean(),
});
export type AccountCapabilities = z.infer<typeof AccountCapabilitiesSchema>;

export const SocialAccountSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  provider: z.enum(SOCIAL_PROVIDERS),
  providerAccountId: z.string(),
  displayName: z.string(),
  username: z.string().nullable(),
  accountType: z.string(),
  avatarUrl: z.string().nullable(),
  grantedScopes: z.array(z.string()),
  capabilities: AccountCapabilitiesSchema,
  connectionStatus: z.enum(["connected", "expired", "revoked", "disconnected"]),
  lastValidatedAt: z.string().nullable(),
  tokenExpiresAt: z.string().nullable(),
  createdAt: z.string(),
});
export type SocialAccountSummary = z.infer<typeof SocialAccountSummarySchema>;

export const ProviderSetupStatusSchema = z.object({
  provider: z.enum(SOCIAL_PROVIDERS),
  name: z.string(),
  configured: z.boolean(),
  oauthSupported: z.boolean(),
  requiredEnv: z.array(z.string()),
  notes: z.string(),
});
export type ProviderSetupStatus = z.infer<typeof ProviderSetupStatusSchema>;
