import { z } from "zod";

export const NotificationSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  title: z.string(),
  message: z.string(),
  type: z.enum(["approval", "scheduled", "published", "failed", "system"]),
  postId: z.string().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type NotificationSummary = z.infer<typeof NotificationSummarySchema>;

export const ReschedulePostInputSchema = z.object({
  scheduledAt: z.string().datetime({ message: "Valid UTC ISO datetime is required" }),
});
export type ReschedulePostInput = z.infer<typeof ReschedulePostInputSchema>;
