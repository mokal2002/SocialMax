import { z } from "zod";
import { SOCIAL_PROVIDERS } from "../constants.js";

export const AI_TEXT_TASK_TYPES = [
  "caption",
  "hashtags",
  "caption_hashtags",
  "ideas",
  "rewrite",
  "shorten",
  "expand",
  "translate",
  "repurpose",
  "cta",
  "variations",
] as const;
export type AiTextTaskType = (typeof AI_TEXT_TASK_TYPES)[number];

export const AI_PROVIDERS = ["gemini", "openai"] as const;
export type AiProviderName = (typeof AI_PROVIDERS)[number];

export const GenerateAiTextInputSchema = z.object({
  taskType: z.enum(AI_TEXT_TASK_TYPES).default("caption"),
  provider: z.enum(AI_PROVIDERS).optional(),
  topic: z.string().trim().min(3, "Topic or brief must be at least 3 characters").max(2000),
  platforms: z.array(z.enum(SOCIAL_PROVIDERS)).min(1).max(8).default(["linkedin"]),
  tone: z.string().trim().min(1).max(80).default("Clear & Practical"),
  language: z.string().trim().min(2).max(60).default("English"),
  audience: z.string().trim().max(200).optional().default("General audience"),
  length: z.enum(["short", "medium", "long"]).default("medium"),
  referenceText: z.string().trim().max(4000).optional().default(""),
  targetLanguage: z.string().trim().max(60).optional(),
  objective: z.string().trim().max(120).optional(),
  keywordsToInclude: z.string().trim().max(300).optional(),
  hashtagsToAvoid: z.string().trim().max(300).optional(),
  variationCount: z.coerce.number().int().min(1).max(3).optional(),
});
export type GenerateAiTextInput = z.infer<typeof GenerateAiTextInputSchema>;

export const AiTextResultSchema = z.object({
  caption: z.string(),
  hashtags: z.array(z.string()),
  suggestedCta: z.string().optional(),
  altText: z.string().optional(),
  rationale: z.string().optional(),
  variations: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  platformVariants: z
    .array(
      z.object({
        platform: z.string(),
        caption: z.string(),
        hashtags: z.array(z.string()).default([]),
      }),
    )
    .default([]),
});
export type AiTextResult = z.infer<typeof AiTextResultSchema>;

export const GenerateAiImageInputSchema = z.object({
  provider: z.enum(AI_PROVIDERS).optional(),
  prompt: z.string().trim().min(5, "Prompt must be at least 5 characters").max(2000),
  aspectRatio: z.enum(["1:1", "16:9", "9:16", "4:5"]).default("1:1"),
  style: z.string().trim().max(120).optional().default("Modern editorial"),
  platform: z.enum(SOCIAL_PROVIDERS).default("instagram"),
});
export type GenerateAiImageInput = z.infer<typeof GenerateAiImageInputSchema>;

export const GenerateAiVideoInputSchema = z.object({
  provider: z.enum(["gemini", "runway", "veo"]).optional(),
  prompt: z.string().trim().min(5, "Prompt must be at least 5 characters").max(2000),
  aspectRatio: z.enum(["16:9", "9:16", "1:1"]).default("16:9"),
  durationSeconds: z.coerce.number().int().min(4).max(15).default(6),
  confirmBillable: z.literal(true, {
    errorMap: () => ({
      message: "Explicit user confirmation is required before starting a billable video job.",
    }),
  }),
});
export type GenerateAiVideoInput = z.infer<typeof GenerateAiVideoInputSchema>;

export const AiJobSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  userId: z.string(),
  provider: z.string(),
  modelName: z.string(),
  taskType: z.string(),
  inputSummary: z.string(),
  status: z.enum(["completed", "failed", "queued", "processing", "cancelled"]),
  result: AiTextResultSchema.nullable(),
  mediaAssetId: z.string().nullable().default(null),
  providerJobId: z.string().nullable().default(null),
  costEstimate: z.string().nullable().default(null),
  usage: z
    .object({
      promptTokens: z.number().optional(),
      completionTokens: z.number().optional(),
      totalTokens: z.number().optional(),
    })
    .nullable(),
  error: z.string().nullable(),
  isAiGenerated: z.literal(true),
  createdAt: z.string(),
});
export type AiJobSummary = z.infer<typeof AiJobSummarySchema>;

export const AiProviderStatusSchema = z.object({
  geminiConfigured: z.boolean(),
  openaiConfigured: z.boolean(),
  videoProviderConfigured: z.boolean().default(false),
  defaultProvider: z.enum(AI_PROVIDERS).nullable(),
});
export type AiProviderStatus = z.infer<typeof AiProviderStatusSchema>;
