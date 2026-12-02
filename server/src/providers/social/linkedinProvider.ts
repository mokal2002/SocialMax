import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { DiscoveredSocialAccount, SocialProviderAdapter } from "./socialProvider.js";

const LINKEDIN_SCOPES = ["openid", "profile", "email", "w_member_social"] as const;

export interface LinkedInProviderConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export class LinkedInSocialProvider implements SocialProviderAdapter {
  public readonly id = "linkedin";
  private readonly fetchFn: typeof fetch;
  private readonly config: LinkedInProviderConfig;

  constructor(
    fetchFn: typeof fetch = fetch,
    config: LinkedInProviderConfig = {
      clientId: env.LINKEDIN_CLIENT_ID,
      clientSecret: env.LINKEDIN_CLIENT_SECRET,
      redirectUri: env.LINKEDIN_REDIRECT_URI,
    },
  ) {
    this.fetchFn = fetchFn;
    this.config = config;
  }

  isConfigured(): boolean {
    return Boolean(this.config.clientId && this.config.clientSecret && this.config.redirectUri);
  }

  getAuthUrl(state: string): string {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "SOCIAL_PROVIDER_NOT_CONFIGURED",
        "LinkedIn credentials (LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET) are not configured.",
      );
    }

    const params = new URLSearchParams({
      response_type: "code",
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      scope: LINKEDIN_SCOPES.join(" "),
      state,
    });
    return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
  }

  async exchangeCodeAndDiscover(code: string): Promise<DiscoveredSocialAccount[]> {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      redirect_uri: this.config.redirectUri,
    });

    const tokenRes = await this.fetchFn("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new AppError(
        400,
        "LINKEDIN_OAUTH_FAILED",
        tokenData.error_description ?? "Failed to exchange LinkedIn OAuth code.",
      );
    }

    const userRes = await this.fetchFn("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = (await userRes.json().catch(() => ({}))) as {
      sub?: string;
      name?: string;
      picture?: string;
      email?: string;
    };

    if (!userRes.ok || !profile.sub) {
      throw new AppError(
        502,
        "LINKEDIN_PROFILE_FAILED",
        "Failed to fetch LinkedIn member profile.",
      );
    }

    return [
      {
        provider: "linkedin",
        providerAccountId: profile.sub,
        displayName: profile.name ?? profile.email ?? "LinkedIn Member",
        username: profile.email ?? null,
        accountType: "LinkedIn Member Profile",
        avatarUrl: profile.picture ?? null,
        accessToken: tokenData.access_token,
        refreshToken: null,
        expiresInSeconds: tokenData.expires_in ?? null,
        grantedScopes: [...LINKEDIN_SCOPES],
        capabilities: {
          textPublishing: true,
          imagePublishing: true,
          videoPublishing: true,
          carouselPublishing: false,
          scheduledPublishing: false,
          analytics: false,
          comments: false,
          messages: false,
          replies: false,
        },
      },
    ];
  }
}
