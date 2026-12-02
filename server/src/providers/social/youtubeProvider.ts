import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import type { DiscoveredSocialAccount, SocialProviderAdapter } from "./socialProvider.js";

const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/youtube.upload",
] as const;

export class YouTubeSocialProvider implements SocialProviderAdapter {
  public readonly id = "youtube";
  private readonly fetchFn: typeof fetch;

  constructor(fetchFn: typeof fetch = fetch) {
    this.fetchFn = fetchFn;
  }

  isConfigured(): boolean {
    return Boolean(
      env.GOOGLE_YOUTUBE_CLIENT_ID && env.GOOGLE_YOUTUBE_CLIENT_SECRET && env.YOUTUBE_REDIRECT_URI,
    );
  }

  getAuthUrl(state: string): string {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "SOCIAL_PROVIDER_NOT_CONFIGURED",
        "YouTube OAuth credentials (GOOGLE_YOUTUBE_CLIENT_ID, GOOGLE_YOUTUBE_CLIENT_SECRET) are not configured.",
      );
    }

    const params = new URLSearchParams({
      client_id: env.GOOGLE_YOUTUBE_CLIENT_ID,
      redirect_uri: env.YOUTUBE_REDIRECT_URI,
      response_type: "code",
      scope: YOUTUBE_SCOPES.join(" "),
      access_type: "offline",
      prompt: "consent",
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async exchangeCodeAndDiscover(code: string): Promise<DiscoveredSocialAccount[]> {
    const body = new URLSearchParams({
      code,
      client_id: env.GOOGLE_YOUTUBE_CLIENT_ID,
      client_secret: env.GOOGLE_YOUTUBE_CLIENT_SECRET,
      redirect_uri: env.YOUTUBE_REDIRECT_URI,
      grant_type: "authorization_code",
    });

    const tokenRes = await this.fetchFn("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new AppError(
        400,
        "YOUTUBE_OAUTH_FAILED",
        tokenData.error_description ?? "Failed to exchange YouTube OAuth code.",
      );
    }

    const channelRes = await this.fetchFn(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      },
    );

    const channelData = (await channelRes.json().catch(() => ({}))) as {
      items?: Array<{
        id: string;
        snippet?: {
          title?: string;
          customUrl?: string;
          thumbnails?: { default?: { url?: string } };
        };
      }>;
    };

    return (channelData.items ?? []).map((ch) => ({
      provider: "youtube",
      providerAccountId: ch.id,
      displayName: ch.snippet?.title ?? "YouTube Channel",
      username: ch.snippet?.customUrl ?? null,
      accountType: "YouTube Channel",
      avatarUrl: ch.snippet?.thumbnails?.default?.url ?? null,
      accessToken: tokenData.access_token!,
      refreshToken: tokenData.refresh_token ?? null,
      expiresInSeconds: tokenData.expires_in ?? null,
      grantedScopes: [...YOUTUBE_SCOPES],
      capabilities: {
        textPublishing: false,
        imagePublishing: false,
        videoPublishing: true,
        carouselPublishing: false,
        scheduledPublishing: true,
        analytics: false,
        comments: false,
        messages: false,
        replies: false,
      },
    }));
  }
}
