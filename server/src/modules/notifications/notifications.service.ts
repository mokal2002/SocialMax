import type { NotificationSummary } from "@socialmax/shared";
import mongoose from "mongoose";
import { AppError } from "../../middleware/errorHandler.js";
import { NotificationModel, type NotificationDocument } from "../../models/Notification.js";

export function toNotificationSummary(doc: NotificationDocument): NotificationSummary {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    postId: doc.postId ? String(doc.postId) : null,
    readAt: doc.readAt ? doc.readAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function createWorkspaceNotification(input: {
  workspaceId: string | mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: "approval" | "scheduled" | "published" | "failed" | "system";
  postId?: string | mongoose.Types.ObjectId | null;
}): Promise<void> {
  await NotificationModel.create({
    workspaceId: input.workspaceId,
    title: input.title,
    message: input.message,
    type: input.type,
    postId: input.postId ?? null,
  }).catch(() => undefined);
}

export async function listWorkspaceNotifications(
  workspaceId: string,
): Promise<NotificationSummary[]> {
  const docs = await NotificationModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(30);
  return docs.map(toNotificationSummary);
}

export async function markNotificationRead(
  workspaceId: string,
  notificationId: string,
): Promise<NotificationSummary> {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new AppError(400, "INVALID_NOTIFICATION_ID", "Invalid notification ID.");
  }
  const doc = await NotificationModel.findOneAndUpdate(
    { _id: notificationId, workspaceId },
    { $set: { readAt: new Date() } },
    { new: true },
  );
  if (!doc) {
    throw new AppError(404, "NOTIFICATION_NOT_FOUND", "Notification not found.");
  }
  return toNotificationSummary(doc);
}

export async function markAllNotificationsRead(workspaceId: string): Promise<void> {
  await NotificationModel.updateMany(
    { workspaceId, readAt: null },
    { $set: { readAt: new Date() } },
  );
}
