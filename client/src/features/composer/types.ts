import type { SocialProvider } from "@socialmax/shared";

export interface ComposerHandoffState {
  loadPostId?: string;
  initialTitle?: string;
  initialCaption?: string;
  initialHashtags?: string[];
  initialCta?: string;
  initialPlatforms?: SocialProvider[];
  initialMediaIds?: string[];
  platformVariants?: Array<{
    platform: string;
    caption: string;
    hashtags?: string[];
  }>;
}
