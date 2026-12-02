import { z } from "zod";
import { POST_STATUSES, SOCIAL_PROVIDERS, type SocialProvider } from "../constants.js";

export interface PlatformCapabilityRule {
  provider: SocialProvider;
  label: string;
  maxCaptionLength: number;
  supportsTextOnly: boolean;
  allowedMediaCategories: Array<"image" | "video">;
  maxMediaCount: number;
  notes: string;
}

export const PLATFORM_CAPABILITY_RULES: Record<SocialProvider, PlatformCapabilityRule> = {
  instagram: {
    provider: "instagram",
    label: "Instagram",
    maxCaptionLength: 2200,
    supportsTextOnly: false,
    allowedMediaCategories: ["image", "video"],
    maxMediaCount: 10,
    notes: "Requires at least one image or video asset.",
  },
  facebook_page: {
    provider: "facebook_page",
    label: "Facebook Pages",
    maxCaptionLength: 63206,
    supportsTextOnly: true,
    allowedMediaCategories: ["image", "video"],
    maxMediaCount: 10,
    notes: "Supports text-only, image, and video posts.",
  },
  linkedin: {
    provider: "linkedin",
    label: "LinkedIn",
    maxCaptionLength: 3000,
    supportsTextOnly: true,
    allowedMediaCategories: ["image", "video"],
    maxMediaCount: 9,
    notes: "Supports text, image, and video posts up to 3,000 characters.",
  },
  youtube: {
    provider: "youtube",
    label: "YouTube",
    maxCaptionLength: 5000,
    supportsTextOnly: false,
    allowedMediaCategories: ["video"],
    maxMediaCount: 1,
    notes: "Requires a video asset (MP4/MOV).",
  },
  x: {
    provider: "x",
    label: "X",
    maxCaptionLength: 280,
    supportsTextOnly: true,
    allowedMediaCategories: ["image", "video"],
    maxMediaCount: 4,
    notes: "Standard posts are limited to 280 characters.",
  },
  tiktok: {
    provider: "tiktok",
    label: "TikTok",
    maxCaptionLength: 2200,
    supportsTextOnly: false,
    allowedMediaCategories: ["video"],
    maxMediaCount: 1,
    notes: "Requires a video asset.",
  },
  pinterest: {
    provider: "pinterest",
    label: "Pinterest",
    maxCaptionLength: 500,
    supportsTextOnly: false,
    allowedMediaCategories: ["image", "video"],
    maxMediaCount: 1,
    notes: "Pins require an image or video asset.",
  },
  threads: {
    provider: "threads",
    label: "Threads",
    maxCaptionLength: 500,
    supportsTextOnly: true,
    allowedMediaCategories: ["image", "video"],
    maxMediaCount: 10,
    notes: "Supports text, image, and video threads up to 500 characters.",
  },
};

export function validateVariantAgainstPlatformRules(input: {
  provider: SocialProvider;
  caption: string;
  mediaMimeTypes: string[];
}): string[] {
  const rule = PLATFORM_CAPABILITY_RULES[input.provider];
  const errors: string[] = [];

  if (input.caption.length > rule.maxCaptionLength) {
    errors.push(
      `${rule.label} caption exceeds ${rule.maxCaptionLength} characters (got ${input.caption.length}).`,
    );
  }

  if (!rule.supportsTextOnly && input.mediaMimeTypes.length === 0) {
    errors.push(`${rule.label} requires media: ${rule.notes}`);
  }

  if (input.mediaMimeTypes.length > rule.maxMediaCount) {
    errors.push(`${rule.label} supports at most ${rule.maxMediaCount} media item(s) per post.`);
  }

  for (const mime of input.mediaMimeTypes) {
    const category = mime.startsWith("video/") ? "video" : "image";
    if (!rule.allowedMediaCategories.includes(category)) {
      errors.push(`${rule.label} does not support ${category} attachments (${mime}).`);
    }
  }

  return errors;
}

export const PostVariantInputSchema = z.object({
  provider: z.enum(SOCIAL_PROVIDERS),
  socialAccountId: z.string().nullable().optional().default(null),
  caption: z.string().max(65000).default(""),
  hashtags: z.array(z.string().trim().max(100)).max(30).default([]),
  mediaAssetIds: z.array(z.string()).max(10).default([]),
});
export type PostVariantInput = z.infer<typeof PostVariantInputSchema>;

export const CreatePostInputSchema = z.object({
  title: z.string().trim().min(1, "Post title is required").max(160),
  internalNotes: z.string().trim().max(2000).optional().default(""),
  approvalRequired: z.boolean().default(true),
  scheduledAt: z.string().datetime().nullable().optional().default(null),
  timezone: z.string().trim().max(64).optional().default("UTC"),
  variants: z.array(PostVariantInputSchema).min(1, "Select at least one platform variant"),
});
export type CreatePostInput = z.infer<typeof CreatePostInputSchema>;

export const UpdatePostInputSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  internalNotes: z.string().trim().max(2000).optional(),
  approvalRequired: z.boolean().optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  timezone: z.string().trim().max(64).optional(),
  variants: z.array(PostVariantInputSchema).min(1).optional(),
});
export type UpdatePostInput = z.infer<typeof UpdatePostInputSchema>;

export const PostVariantSummarySchema = z.object({
  id: z.string(),
  postId: z.string(),
  socialAccountId: z.string().nullable(),
  provider: z.enum(SOCIAL_PROVIDERS),
  caption: z.string(),
  hashtags: z.array(z.string()),
  mediaAssetIds: z.array(z.string()),
  status: z.enum(POST_STATUSES),
  providerPostId: z.string().nullable(),
  publishedAt: z.string().nullable(),
  lastError: z.string().nullable(),
  attemptCount: z.number(),
  validationErrors: z.array(z.string()).default([]),
});
export type PostVariantSummary = z.infer<typeof PostVariantSummarySchema>;

export const PostSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  createdBy: z.string(),
  title: z.string(),
  internalNotes: z.string(),
  status: z.enum(POST_STATUSES),
  scheduledAt: z.string().nullable(),
  timezone: z.string(),
  approvalRequired: z.boolean(),
  approvedBy: z.string().nullable(),
  approvedAt: z.string().nullable(),
  variants: z.array(PostVariantSummarySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PostSummary = z.infer<typeof PostSummarySchema>;
