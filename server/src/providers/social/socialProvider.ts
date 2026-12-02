import type { AccountCapabilities, SocialProvider } from "@socialmax/shared";

export interface DiscoveredSocialAccount {
  provider: SocialProvider;
  providerAccountId: string;
  displayName: string;
  username: string | null;
  accountType: string;
  avatarUrl: string | null;
  accessToken: string;
  refreshToken: string | null;
  expiresInSeconds: number | null;
  grantedScopes: string[];
  capabilities: AccountCapabilities;
}

export interface PublishToProviderInput {
  providerAccountId: string;
  accessToken: string;
  caption: string;
  mediaDeliveryUrls: string[];
}

export interface PublishToProviderResult {
  providerPostId: string;
  publishedAt: string;
  rawResponse?: unknown;
}

export interface SocialProviderAdapter {
  readonly id: string;
  isConfigured(): boolean;
  getAuthUrl(state: string): string;
  exchangeCodeAndDiscover(code: string): Promise<DiscoveredSocialAccount[]>;
}
