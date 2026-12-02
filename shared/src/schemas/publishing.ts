import { z } from "zod";
import { SOCIAL_PROVIDERS } from "../constants.js";

export const SchedulePostInputSchema = z.object({
  scheduledAt: z.string().datetime({ message: "Valid ISO datetime is required" }),
  timezone: z.string().trim().max(64).optional(),
});
export type SchedulePostInput = z.infer<typeof SchedulePostInputSchema>;

export const PublishJobSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  postId: z.string(),
  postVariantId: z.string(),
  provider: z.enum(SOCIAL_PROVIDERS),
  scheduledAt: z.string(),
  status: z.enum(["queued", "processing", "completed", "failed", "cancelled"]),
  idempotencyKey: z.string(),
  attempts: z.number(),
  maxAttempts: z.number(),
  lastError: z.string().nullable(),
  isTransientError: z.boolean().nullable(),
  providerPostId: z.string().nullable(),
  queueMode: z.enum(["bullmq_redis", "dev_fallback"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PublishJobSummary = z.infer<typeof PublishJobSummarySchema>;
