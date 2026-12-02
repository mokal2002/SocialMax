import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { DiscoveredSocialAccount, SocialProviderAdapter } from "./socialProvider.js";

const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
] as const;

export class MetaSocialProvider implements SocialProviderAdapter {
  public readonly id = "meta";
  private readonly fetchFn: typeof fetch;

  constructor(fetchFn: typeof fetch = fetch) {
    this.fetchFn = fetchFn;
  }

  isConfigured(): boolean {
    return Boolean(env.META_APP_ID && env.META_APP_SECRET && env.META_REDIRECT_URI);
  }

  getAuthUrl(state: string): string {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "SOCIAL_PROVIDER_NOT_CONFIGURED",
        "Meta App credentials (META_APP_ID, META_APP_SECRET) are not configured.",
      );
    }

    const params = new URLSearchParams({
      client_id: env.META_APP_ID,
      redirect_uri: env.META_REDIRECT_URI,
      response_type: "code",
      scope: META_SCOPES.join(","),
      state,
    });
    return `https://www.facebook.com/dialog/oauth?${params.toString()}`;
  }

  async exchangeCodeAndDiscover(code: string): Promise<DiscoveredSocialAccount[]> {
    const tokenUrl = new URL("https://graph.facebook.com/v22.0/oauth/access_token");
    tokenUrl.searchParams.set("client_id", env.META_APP_ID);
    tokenUrl.searchParams.set("client_secret", env.META_APP_SECRET);
    tokenUrl.searchParams.set("redirect_uri", env.META_REDIRECT_URI);
    tokenUrl.searchParams.set("code", code);

    const tokenRes = await this.fetchFn(tokenUrl);
    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
      error?: { message?: string };
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new AppError(
        400,
        "META_OAUTH_FAILED",
        tokenData.error?.message ?? "Failed to exchange Meta OAuth code.",
      );
    }

    const accountsUrl = new URL("https://graph.facebook.com/v22.0/me/accounts");
    accountsUrl.searchParams.set(
      "fields",
      "id,name,access_token,instagram_business_account{id,username,name,profile_picture_url}",
    );
    accountsUrl.searchParams.set("access_token", tokenData.access_token);

    const accountsRes = await this.fetchFn(accountsUrl);
    const accountsData = (await accountsRes.json().catch(() => ({}))) as {
      data?: Array<{
        id: string;
        name: string;
        access_token?: string;
        instagram_business_account?: {
          id: string;
          username?: string;
          name?: string;
          profile_picture_url?: string;
        };
      }>;
    };

    const discovered: DiscoveredSocialAccount[] = [];
    for (const page of accountsData.data ?? []) {
      const pageToken = page.access_token ?? tokenData.access_token;
      discovered.push({
        provider: "facebook_page",
        providerAccountId: page.id,
        displayName: page.name,
        username: null,
        accountType: "Facebook Page",
        avatarUrl: null,
        accessToken: pageToken,
        refreshToken: null,
        expiresInSeconds: tokenData.expires_in ?? null,
        grantedScopes: [...META_SCOPES],
        capabilities: {
          textPublishing: true,
          imagePublishing: true,
          videoPublishing: true,
          carouselPublishing: true,
          scheduledPublishing: true,
          analytics: true,
          comments: true,
          messages: false,
          replies: true,
        },
      });

      if (page.instagram_business_account) {
        const ig = page.instagram_business_account;
        discovered.push({
          provider: "instagram",
          providerAccountId: ig.id,
          displayName: ig.name ?? ig.username ?? "Instagram Business",
          username: ig.username ?? null,
          accountType: "Instagram Professional",
          avatarUrl: ig.profile_picture_url ?? null,
          accessToken: pageToken,
          refreshToken: null,
          expiresInSeconds: tokenData.expires_in ?? null,
          grantedScopes: [...META_SCOPES],
          capabilities: {
            textPublishing: false,
            imagePublishing: true,
            videoPublishing: true,
            carouselPublishing: true,
            scheduledPublishing: true,
            analytics: true,
            comments: true,
            messages: false,
            replies: true,
          },
        });
      }
    }

    return discovered;
  }
}
