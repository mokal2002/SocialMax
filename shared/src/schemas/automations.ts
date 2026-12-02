import { z } from "zod";
import { SOCIAL_PROVIDERS } from "../constants.js";

export const CreateAutomationInputSchema = z.object({
  name: z.string().trim().min(2, "Automation name is required").max(100),
  topic: z.string().trim().min(3, "Content topic is required").max(500),
  platforms: z.array(z.enum(SOCIAL_PROVIDERS)).min(1).default(["linkedin"]),
  scheduleCron: z.string().trim().min(1).max(64).default("0 9 * * 1"),
  timezone: z.string().trim().max(64).default("UTC"),
  quietHoursStart: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .default("22:00"),
  quietHoursEnd: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .default("07:00"),
  useAiText: z.boolean().default(true),
  useAiMedia: z.boolean().default(false),
  approvalMode: z.enum(["approval_required", "auto_publish"]).default("approval_required"),
});
export type CreateAutomationInput = z.infer<typeof CreateAutomationInputSchema>;

export const AutomationSummarySchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  name: z.string(),
  topic: z.string(),
  platforms: z.array(z.enum(SOCIAL_PROVIDERS)),
  enabled: z.boolean(),
  scheduleCron: z.string(),
  timezone: z.string(),
  quietHoursStart: z.string(),
  quietHoursEnd: z.string(),
  useAiText: z.boolean(),
  useAiMedia: z.boolean(),
  approvalMode: z.enum(["approval_required", "auto_publish"]),
  lastRunAt: z.string().nullable(),
  createdAt: z.string(),
});
export type AutomationSummary = z.infer<typeof AutomationSummarySchema>;

export const AutomationRunSummarySchema = z.object({
  id: z.string(),
  automationId: z.string(),
  workspaceId: z.string(),
  status: z.enum(["completed", "skipped_paused", "skipped_quiet_hours", "failed"]),
  generatedPostId: z.string().nullable(),
  logs: z.array(z.string()),
  startedAt: z.string(),
  finishedAt: z.string(),
});
export type AutomationRunSummary = z.infer<typeof AutomationRunSummarySchema>;
