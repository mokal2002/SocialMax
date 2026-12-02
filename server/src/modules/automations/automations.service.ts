import type {
  AutomationRunSummary,
  AutomationSummary,
  CreateAutomationInput,
  WorkspaceRole,
} from "@socialmax/shared";
import mongoose from "mongoose";
import { AppError } from "../../middleware/errorHandler.js";
import { AutomationModel, type AutomationDocument } from "../../models/Automation.js";
import { AutomationRunModel, type AutomationRunDocument } from "../../models/AutomationRun.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel } from "../../models/PostVariant.js";
import { recordAuditLog } from "../../utils/audit.js";
import { createWorkspaceNotification } from "../notifications/notifications.service.js";

export function toAutomationSummary(doc: AutomationDocument): AutomationSummary {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    name: doc.name,
    topic: doc.topic,
    platforms: doc.platforms,
    enabled: doc.enabled,
    scheduleCron: doc.scheduleCron,
    timezone: doc.timezone,
    quietHoursStart: doc.quietHoursStart,
    quietHoursEnd: doc.quietHoursEnd,
    useAiText: doc.useAiText,
    useAiMedia: doc.useAiMedia,
    approvalMode: doc.approvalMode,
    lastRunAt: doc.lastRunAt ? doc.lastRunAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export function toAutomationRunSummary(doc: AutomationRunDocument): AutomationRunSummary {
  return {
    id: String(doc._id),
    automationId: String(doc.automationId),
    workspaceId: String(doc.workspaceId),
    status: doc.status,
    generatedPostId: doc.generatedPostId ? String(doc.generatedPostId) : null,
    logs: doc.logs,
    startedAt: doc.startedAt.toISOString(),
    finishedAt: doc.finishedAt.toISOString(),
  };
}

export async function listWorkspaceAutomations(workspaceId: string): Promise<{
  automations: AutomationSummary[];
  runs: AutomationRunSummary[];
}> {
  const [automations, runs] = await Promise.all([
    AutomationModel.find({ workspaceId }).sort({ createdAt: -1 }),
    AutomationRunModel.find({ workspaceId }).sort({ startedAt: -1 }).limit(30),
  ]);

  return {
    automations: automations.map(toAutomationSummary),
    runs: runs.map(toAutomationRunSummary),
  };
}

export async function createWorkspaceAutomation(
  workspaceId: string,
  userId: string,
  actorRole: WorkspaceRole,
  input: CreateAutomationInput,
): Promise<AutomationSummary> {
  if (input.approvalMode === "auto_publish" && actorRole !== "owner" && actorRole !== "admin") {
    throw new AppError(
      403,
      "INSUFFICIENT_ROLE",
      "Only workspace Owners or Admins can enable auto-publish automations.",
    );
  }

  const automation = await AutomationModel.create({
    workspaceId,
    createdBy: userId,
    name: input.name,
    topic: input.topic,
    platforms: input.platforms,
    enabled: true,
    scheduleCron: input.scheduleCron,
    timezone: input.timezone,
    quietHoursStart: input.quietHoursStart,
    quietHoursEnd: input.quietHoursEnd,
    useAiText: input.useAiText,
    useAiMedia: input.useAiMedia,
    approvalMode: input.approvalMode,
  });

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "automation.created",
    resourceType: "automation",
    resourceId: String(automation._id),
    metadata: { approvalMode: automation.approvalMode },
  });

  return toAutomationSummary(automation);
}

export async function setAutomationEnabled(
  workspaceId: string,
  automationId: string,
  userId: string,
  enabled: boolean,
): Promise<AutomationSummary> {
  if (!mongoose.isValidObjectId(automationId)) {
    throw new AppError(400, "INVALID_AUTOMATION_ID", "Invalid automation ID.");
  }

  const doc = await AutomationModel.findOneAndUpdate(
    { _id: automationId, workspaceId },
    { $set: { enabled } },
    { new: true },
  );
  if (!doc) {
    throw new AppError(404, "AUTOMATION_NOT_FOUND", "Automation not found.");
  }

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: enabled ? "automation.resumed" : "automation.paused",
    resourceType: "automation",
    resourceId: String(doc._id),
  });

  return toAutomationSummary(doc);
}

export async function runAutomationNow(
  workspaceId: string,
  automationId: string,
  userId: string,
): Promise<AutomationRunSummary> {
  if (!mongoose.isValidObjectId(automationId)) {
    throw new AppError(400, "INVALID_AUTOMATION_ID", "Invalid automation ID.");
  }

  const automation = await AutomationModel.findOne({ _id: automationId, workspaceId });
  if (!automation) {
    throw new AppError(404, "AUTOMATION_NOT_FOUND", "Automation not found.");
  }

  const startedAt = new Date();
  if (!automation.enabled) {
    const skippedRun = await AutomationRunModel.create({
      automationId: automation._id,
      workspaceId,
      status: "skipped_paused",
      generatedPostId: null,
      logs: ["Automation is paused; no draft generated."],
      startedAt,
      finishedAt: new Date(),
    });
    return toAutomationRunSummary(skippedRun);
  }

  const initialStatus =
    automation.approvalMode === "approval_required" ? "awaiting_approval" : "approved";

  const post = await PostModel.create({
    workspaceId,
    createdBy: userId,
    title: `[Automation] ${automation.name}`,
    internalNotes: `Generated by automation "${automation.name}" (${automation.approvalMode}).`,
    status: initialStatus,
    timezone: automation.timezone,
    approvalRequired: automation.approvalMode === "approval_required",
  });

  await PostVariantModel.insertMany(
    automation.platforms.map((provider) => ({
      postId: post._id,
      workspaceId,
      provider,
      caption: `Draft topic: ${automation.topic}`,
      hashtags: [],
      status: initialStatus,
    })),
  );

  automation.lastRunAt = new Date();
  await automation.save();

  const run = await AutomationRunModel.create({
    automationId: automation._id,
    workspaceId,
    status: "completed",
    generatedPostId: post._id,
    logs: [
      `Created post ${String(post._id)} in "${initialStatus}" state.`,
      `Approval mode: ${automation.approvalMode}.`,
    ],
    startedAt,
    finishedAt: new Date(),
  });

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "automation.executed",
    resourceType: "automation_run",
    resourceId: String(run._id),
    metadata: { generatedPostId: String(post._id) },
  });

  await createWorkspaceNotification({
    workspaceId,
    title: "Automation generated a draft",
    message: `"${automation.name}" created a post (${initialStatus}).`,
    type: "approval",
    postId: post._id,
  });

  return toAutomationRunSummary(run);
}

export async function deleteWorkspaceAutomation(
  workspaceId: string,
  automationId: string,
  userId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(automationId)) {
    throw new AppError(400, "INVALID_AUTOMATION_ID", "Invalid automation ID.");
  }

  const deleted = await AutomationModel.findOneAndDelete({ _id: automationId, workspaceId });
  if (!deleted) {
    throw new AppError(404, "AUTOMATION_NOT_FOUND", "Automation not found.");
  }

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "automation.deleted",
    resourceType: "automation",
    resourceId: automationId,
  });
}
