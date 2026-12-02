import type { Types } from "mongoose";
import { AuditLogModel } from "../models/AuditLog.js";
import { logger } from "../config/logger.js";

interface AuditInput {
  workspaceId?: Types.ObjectId | string | null;
  actorUserId: Types.ObjectId | string;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    await AuditLogModel.create({
      workspaceId: input.workspaceId ?? null,
      actorUserId: input.actorUserId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      metadata: input.metadata ?? {},
    });
  } catch (error) {
    logger.warn({ err: error, action: input.action }, "Failed to persist audit log");
  }
}
