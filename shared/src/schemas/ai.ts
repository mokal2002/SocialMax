import { z } from "zod";
import { SOCIAL_PROVIDERS } from "../constants.js";

export const AI_TEXT_TASK_TYPES = [
  "caption",
  "hashtags",
  "ideas",
  "rewrite",
  "shorten",
  "expand",
  "translate",
  "repurpose",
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
});
export type GenerateAiTextInput = z.infer<typeof GenerateAiTextInputSchema>;

export const AiTextResultSchema = z.object({
  caption: z.string(),
  hashtags: z.array(z.string()),
  suggestedCta: z.string().optional(),
  altText: z.string().optional(),
  rationale: z.string().optional(),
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

export const AiJobSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  userId: z.string(),
  provider: z.string(),
  modelName: z.string(),
  taskType: z.string(),
  inputSummary: z.string(),
  status: z.enum(["completed", "failed", "queued", "processing"]),
  result: AiTextResultSchema.nullable(),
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
  defaultProvider: z.enum(AI_PROVIDERS).nullable(),
});
export type AiProviderStatus = z.infer<typeof AiProviderStatusSchema>;
