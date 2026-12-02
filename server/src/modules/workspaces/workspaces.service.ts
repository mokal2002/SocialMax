import type {
  CreateWorkspaceInput,
  InviteMemberInput,
  UpdateMemberRoleInput,
  UpdateWorkspaceInput,
  WorkspaceMemberSummary,
  WorkspaceSummary,
} from "@socialmax/shared";
import mongoose from "mongoose";
import { AppError } from "../../middleware/errorHandler.js";
import { AiJobModel } from "../../models/AIJob.js";
import { AnalyticsSnapshotModel } from "../../models/AnalyticsSnapshot.js";
import { AuditLogModel } from "../../models/AuditLog.js";
import { AutomationModel } from "../../models/Automation.js";
import { AutomationRunModel } from "../../models/AutomationRun.js";
import { InboxItemModel } from "../../models/InboxItem.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { NotificationModel } from "../../models/Notification.js";
import { OAuthStateModel } from "../../models/OAuthState.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel } from "../../models/PostVariant.js";
import { PublishJobModel } from "../../models/PublishJob.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";
import { SocialCredentialModel } from "../../models/SocialCredential.js";
import { StorageConnectionModel } from "../../models/StorageConnection.js";
import { UserModel, type UserDocument } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceIntegrationConfigModel } from "../../models/WorkspaceIntegrationConfig.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import { recordAuditLog } from "../../utils/audit.js";
import { buildWorkspaceSlug, toWorkspaceSummary } from "../auth/auth.service.js";

export async function createWorkspace(
  actorUserId: string,
  input: CreateWorkspaceInput,
): Promise<WorkspaceSummary> {
  const workspace = await WorkspaceModel.create({
    name: input.name,
    slug: buildWorkspaceSlug(input.name),
    ownerId: actorUserId,
    timezone: input.timezone,
    brandVoice: input.brandVoice,
    brandGuidelines: input.brandGuidelines,
  });

  await WorkspaceMemberModel.create({
    workspaceId: workspace._id,
    userId: actorUserId,
    role: "owner",
    status: "active",
  });

  await recordAuditLog({
    workspaceId: workspace._id,
    actorUserId,
    action: "workspace.created",
    resourceType: "workspace",
    resourceId: String(workspace._id),
    metadata: { name: workspace.name },
  });

  return toWorkspaceSummary(workspace, "owner");
}

export async function getWorkspaceById(
  workspaceId: string,
  role: WorkspaceSummary["role"],
): Promise<WorkspaceSummary> {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }
  return toWorkspaceSummary(workspace, role);
}

export async function updateWorkspace(
  workspaceId: string,
  actorUserId: string,
  role: WorkspaceSummary["role"],
  input: UpdateWorkspaceInput,
): Promise<WorkspaceSummary> {
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.timezone !== undefined) updates.timezone = input.timezone;
  if (input.brandVoice !== undefined) updates.brandVoice = input.brandVoice;
  if (input.brandGuidelines !== undefined) updates.brandGuidelines = input.brandGuidelines;

  const workspace = await WorkspaceModel.findByIdAndUpdate(
    workspaceId,
    { $set: updates },
    { new: true },
  );
  if (!workspace) {
    throw new AppError(404, "WORKSPACE_NOT_FOUND", "Workspace not found.");
  }

  await recordAuditLog({
    workspaceId: workspace._id,
    actorUserId,
    action: "workspace.updated",
    resourceType: "workspace",
    resourceId: String(workspace._id),
    metadata: { updatedFields: Object.keys(updates) },
  });

  return toWorkspaceSummary(workspace, role);
}

export async function listWorkspaceMembers(workspaceId: string): Promise<WorkspaceMemberSummary[]> {
  const memberships = await WorkspaceMemberModel.find({ workspaceId })
    .populate<{ userId: UserDocument | null }>("userId")
    .sort({ createdAt: 1 });

  const results: WorkspaceMemberSummary[] = [];
  for (const member of memberships) {
    if (!member.userId) continue;
    results.push({
      id: String(member._id),
      workspaceId: String(member.workspaceId),
      userId: String(member.userId._id),
      name: member.userId.name,
      email: member.userId.email,
      role: member.role,
      status: member.status,
      createdAt: member.createdAt.toISOString(),
    });
  }
  return results;
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  actorUserId: string,
  input: InviteMemberInput,
): Promise<WorkspaceMemberSummary> {
  const targetUser = await UserModel.findOne({ email: input.email });
  if (!targetUser) {
    throw new AppError(
      404,
      "USER_NOT_FOUND",
      "No registered SocialMax user found with that email. Ask them to register first.",
    );
  }

  const existing = await WorkspaceMemberModel.findOne({
    workspaceId,
    userId: targetUser._id,
  });
  if (existing) {
    throw new AppError(409, "ALREADY_MEMBER", "This user is already a member of the workspace.");
  }

  const membership = await WorkspaceMemberModel.create({
    workspaceId,
    userId: targetUser._id,
    role: input.role,
    status: "active",
  });

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "workspace.member_added",
    resourceType: "workspace_member",
    resourceId: String(membership._id),
    metadata: { targetUserId: String(targetUser._id), role: input.role },
  });

  return {
    id: String(membership._id),
    workspaceId: String(membership.workspaceId),
    userId: String(targetUser._id),
    name: targetUser.name,
    email: targetUser.email,
    role: membership.role,
    status: membership.status,
    createdAt: membership.createdAt.toISOString(),
  };
}

export async function updateWorkspaceMemberRole(
  workspaceId: string,
  memberId: string,
  actorUserId: string,
  input: UpdateMemberRoleInput,
): Promise<WorkspaceMemberSummary> {
  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError(400, "INVALID_MEMBER_ID", "Invalid member ID.");
  }

  const membership = await WorkspaceMemberModel.findOne({ _id: memberId, workspaceId });
  if (!membership) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Workspace member not found.");
  }

  if (membership.role === "owner") {
    throw new AppError(400, "CANNOT_CHANGE_OWNER", "The workspace owner role cannot be changed.");
  }

  membership.role = input.role;
  await membership.save();

  const user = await UserModel.findById(membership.userId);
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Member user account not found.");
  }

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "workspace.member_role_updated",
    resourceType: "workspace_member",
    resourceId: String(membership._id),
    metadata: { role: input.role },
  });

  return {
    id: String(membership._id),
    workspaceId: String(membership.workspaceId),
    userId: String(user._id),
    name: user.name,
    email: user.email,
    role: membership.role,
    status: membership.status,
    createdAt: membership.createdAt.toISOString(),
  };
}

export async function removeWorkspaceMember(
  workspaceId: string,
  memberId: string,
  actorUserId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError(400, "INVALID_MEMBER_ID", "Invalid member ID.");
  }

  const membership = await WorkspaceMemberModel.findOne({ _id: memberId, workspaceId });
  if (!membership) {
    throw new AppError(404, "MEMBER_NOT_FOUND", "Workspace member not found.");
  }

  if (membership.role === "owner") {
    throw new AppError(400, "CANNOT_REMOVE_OWNER", "The workspace owner cannot be removed.");
  }

  await WorkspaceMemberModel.deleteOne({ _id: membership._id });

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "workspace.member_removed",
    resourceType: "workspace_member",
    resourceId: String(membership._id),
    metadata: { removedUserId: String(membership.userId) },
  });
}

export async function listWorkspaceAuditLogs(workspaceId: string) {
  const logs = await AuditLogModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(50);
  return logs.map((log) => ({
    id: String(log._id),
    action: log.action,
    resourceType: log.resourceType,
    resourceId: log.resourceId,
    actorUserId: String(log.actorUserId),
    metadata: log.metadata,
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function deleteWorkspaceAndData(workspaceId: string): Promise<void> {
  await Promise.all([
    PostVariantModel.deleteMany({ workspaceId }),
    PostModel.deleteMany({ workspaceId }),
    PublishJobModel.deleteMany({ workspaceId }),
    MediaAssetModel.deleteMany({ workspaceId }),
    StorageConnectionModel.deleteMany({ workspaceId }),
    SocialCredentialModel.deleteMany({ workspaceId }),
    SocialAccountModel.deleteMany({ workspaceId }),
    AiJobModel.deleteMany({ workspaceId }),
    AutomationRunModel.deleteMany({ workspaceId }),
    AutomationModel.deleteMany({ workspaceId }),
    AnalyticsSnapshotModel.deleteMany({ workspaceId }),
    InboxItemModel.deleteMany({ workspaceId }),
    NotificationModel.deleteMany({ workspaceId }),
    OAuthStateModel.deleteMany({ workspaceId }),
    AuditLogModel.deleteMany({ workspaceId }),
    WorkspaceIntegrationConfigModel.deleteMany({ workspaceId }),
    WorkspaceMemberModel.deleteMany({ workspaceId }),
  ]);
  await WorkspaceModel.deleteOne({ _id: workspaceId });
}
