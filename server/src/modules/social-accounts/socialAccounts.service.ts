import type { ProviderSetupStatus, SocialAccountSummary } from "@socialmax/shared";
import mongoose from "mongoose";
import { AppError } from "../../middleware/errorHandler.js";
import { OAuthStateModel } from "../../models/OAuthState.js";
import { SocialAccountModel, type SocialAccountDocument } from "../../models/SocialAccount.js";
import { SocialCredentialModel } from "../../models/SocialCredential.js";
import { LinkedInSocialProvider } from "../../providers/social/linkedinProvider.js";
import { MetaSocialProvider } from "../../providers/social/metaProvider.js";
import type { SocialProviderAdapter } from "../../providers/social/socialProvider.js";
import { YouTubeSocialProvider } from "../../providers/social/youtubeProvider.js";
import { recordAuditLog } from "../../utils/audit.js";
import { generateOpaqueToken } from "../../utils/crypto.js";
import { encryptSecret } from "../../utils/tokenEncryption.js";
import { resolveWorkspaceIntegrationConfig } from "../workspaces/integrationConfig.service.js";

function getAdapterRegistry(): Record<string, SocialProviderAdapter> {
  return {
    meta: new MetaSocialProvider(),
    linkedin: new LinkedInSocialProvider(),
    youtube: new YouTubeSocialProvider(),
  };
}

async function getWorkspaceAdapterRegistry(
  workspaceId: string,
): Promise<Record<string, SocialProviderAdapter>> {
  const cfg = await resolveWorkspaceIntegrationConfig(workspaceId);
  return {
    meta: new MetaSocialProvider(fetch, cfg.meta),
    linkedin: new LinkedInSocialProvider(fetch, cfg.linkedin),
    youtube: new YouTubeSocialProvider(fetch, cfg.youtube),
  };
}

export function toSocialAccountSummary(doc: SocialAccountDocument): SocialAccountSummary {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    provider: doc.provider,
    providerAccountId: doc.providerAccountId,
    displayName: doc.displayName,
    username: doc.username,
    accountType: doc.accountType,
    avatarUrl: doc.avatarUrl,
    grantedScopes: doc.grantedScopes,
    capabilities: doc.capabilities,
    connectionStatus: doc.connectionStatus,
    lastValidatedAt: doc.lastValidatedAt ? doc.lastValidatedAt.toISOString() : null,
    tokenExpiresAt: doc.tokenExpiresAt ? doc.tokenExpiresAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function listWorkspaceProviderSetupStatuses(
  workspaceId: string,
): Promise<ProviderSetupStatus[]> {
  const adapters = await getWorkspaceAdapterRegistry(workspaceId);
  return listProviderSetupStatuses(adapters);
}

export function listProviderSetupStatuses(
  adapters: Record<string, SocialProviderAdapter> = getAdapterRegistry(),
): ProviderSetupStatus[] {
  return [
    {
      provider: "instagram",
      name: "Instagram",
      configured: adapters.meta!.isConfigured(),
      oauthSupported: true,
      requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
      notes: "Connected via Meta Login for Business with a linked Facebook Page.",
    },
    {
      provider: "facebook_page",
      name: "Facebook Pages",
      configured: adapters.meta!.isConfigured(),
      oauthSupported: true,
      requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
      notes: "Requires pages_manage_posts and pages_read_engagement permissions.",
    },
    {
      provider: "linkedin",
      name: "LinkedIn",
      configured: adapters.linkedin!.isConfigured(),
      oauthSupported: true,
      requiredEnv: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_REDIRECT_URI"],
      notes: "Supports Member Profiles via Share on LinkedIn (w_member_social).",
    },
    {
      provider: "youtube",
      name: "YouTube",
      configured: adapters.youtube!.isConfigured(),
      oauthSupported: true,
      requiredEnv: [
        "GOOGLE_YOUTUBE_CLIENT_ID",
        "GOOGLE_YOUTUBE_CLIENT_SECRET",
        "YOUTUBE_REDIRECT_URI",
      ],
      notes: "Supports video uploads via youtube.upload scope.",
    },
    {
      provider: "x",
      name: "X",
      configured: false,
      oauthSupported: false,
      requiredEnv: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
      notes: "Adapter requires X API developer tier credentials.",
    },
    {
      provider: "tiktok",
      name: "TikTok",
      configured: false,
      oauthSupported: false,
      requiredEnv: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
      notes: "Requires TikTok Content Posting API audit approval.",
    },
    {
      provider: "pinterest",
      name: "Pinterest",
      configured: false,
      oauthSupported: false,
      requiredEnv: ["PINTEREST_APP_ID", "PINTEREST_APP_SECRET"],
      notes: "Optional adapter; requires Pinterest Standard Access.",
    },
    {
      provider: "threads",
      name: "Threads",
      configured: false,
      oauthSupported: false,
      requiredEnv: ["META_APP_ID", "META_APP_SECRET"],
      notes: "Optional adapter via Meta Threads API.",
    },
  ];
}

export async function listWorkspaceSocialAccounts(
  workspaceId: string,
): Promise<SocialAccountSummary[]> {
  const accounts = await SocialAccountModel.find({ workspaceId }).sort({ createdAt: -1 });
  return accounts.map(toSocialAccountSummary);
}

export async function createSocialConnectUrl(
  workspaceId: string,
  userId: string,
  providerKey: string,
  adapters?: Record<string, SocialProviderAdapter>,
): Promise<string> {
  const resolvedAdapters = adapters ?? (await getWorkspaceAdapterRegistry(workspaceId));
  const normalizedKey =
    providerKey === "instagram" || providerKey === "facebook_page" ? "meta" : providerKey;
  const adapter = resolvedAdapters[normalizedKey];
  if (!adapter) {
    throw new AppError(400, "UNSUPPORTED_PROVIDER", `Provider "${providerKey}" is not supported.`);
  }

  const state = generateOpaqueToken(24);
  await OAuthStateModel.create({
    state,
    provider: normalizedKey,
    workspaceId,
    userId,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  return adapter.getAuthUrl(state);
}

export async function completeSocialOAuthCallback(
  providerKey: string,
  code: string,
  state: string,
  adapters?: Record<string, SocialProviderAdapter>,
): Promise<{ workspaceId: string; connectedCount: number }> {
  if (!["meta", "linkedin", "youtube"].includes(providerKey)) {
    throw new AppError(400, "UNSUPPORTED_PROVIDER", `Unsupported provider "${providerKey}".`);
  }

  const stateDoc = await OAuthStateModel.findOneAndDelete({
    state,
    provider: providerKey,
    expiresAt: { $gt: new Date() },
  });

  if (!stateDoc) {
    throw new AppError(400, "INVALID_OAUTH_STATE", "OAuth state is invalid or has expired.");
  }

  const resolvedAdapters =
    adapters ?? (await getWorkspaceAdapterRegistry(String(stateDoc.workspaceId)));
  const adapter = resolvedAdapters[providerKey];
  if (!adapter) {
    throw new AppError(400, "UNSUPPORTED_PROVIDER", `Unsupported provider "${providerKey}".`);
  }

  const discovered = await adapter.exchangeCodeAndDiscover(code);

  for (const item of discovered) {
    const tokenExpiresAt = item.expiresInSeconds
      ? new Date(Date.now() + item.expiresInSeconds * 1000)
      : null;

    const account = await SocialAccountModel.findOneAndUpdate(
      {
        workspaceId: stateDoc.workspaceId,
        provider: item.provider,
        providerAccountId: item.providerAccountId,
      },
      {
        $set: {
          displayName: item.displayName,
          username: item.username,
          accountType: item.accountType,
          avatarUrl: item.avatarUrl,
          grantedScopes: item.grantedScopes,
          capabilities: item.capabilities,
          connectionStatus: "connected",
          lastValidatedAt: new Date(),
          tokenExpiresAt,
        },
      },
      { upsert: true, new: true },
    );

    await SocialCredentialModel.findOneAndUpdate(
      { socialAccountId: account._id },
      {
        $set: {
          workspaceId: stateDoc.workspaceId,
          encryptedAccessToken: encryptSecret(item.accessToken),
          encryptedRefreshToken: item.refreshToken ? encryptSecret(item.refreshToken) : null,
          tokenExpiresAt,
        },
      },
      { upsert: true, new: true },
    );
  }

  await recordAuditLog({
    workspaceId: stateDoc.workspaceId,
    actorUserId: stateDoc.userId,
    action: "social_account.connected",
    resourceType: "social_account",
    resourceId: providerKey,
    metadata: { discoveredCount: discovered.length },
  });

  return {
    workspaceId: String(stateDoc.workspaceId),
    connectedCount: discovered.length,
  };
}

export async function disconnectSocialAccount(
  workspaceId: string,
  accountId: string,
  actorUserId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(accountId)) {
    throw new AppError(400, "INVALID_ACCOUNT_ID", "Invalid social account ID.");
  }

  const account = await SocialAccountModel.findOne({ _id: accountId, workspaceId });
  if (!account) {
    throw new AppError(404, "SOCIAL_ACCOUNT_NOT_FOUND", "Social account not found.");
  }

  await SocialCredentialModel.deleteOne({ socialAccountId: account._id, workspaceId });
  await SocialAccountModel.deleteOne({ _id: account._id, workspaceId });

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "social_account.disconnected",
    resourceType: "social_account",
    resourceId: accountId,
    metadata: { provider: account.provider, displayName: account.displayName },
  });
}
