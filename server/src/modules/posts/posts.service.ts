import {
  validateVariantAgainstPlatformRules,
  type CreatePostInput,
  type PostSummary,
  type PostVariantInput,
  type PostVariantSummary,
  type UpdatePostInput,
} from "@socialmax/shared";
import mongoose from "mongoose";
import { AppError } from "../../middleware/errorHandler.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { PostModel, type PostDocument } from "../../models/Post.js";
import { PostVariantModel, type PostVariantDocument } from "../../models/PostVariant.js";
import { recordAuditLog } from "../../utils/audit.js";
import { createWorkspaceNotification } from "../notifications/notifications.service.js";

async function resolveWorkspaceMediaMimeMap(
  workspaceId: string,
  variants: PostVariantInput[],
): Promise<Map<string, string>> {
  const allIds = Array.from(new Set(variants.flatMap((v) => v.mediaAssetIds)));
  const mimeMap = new Map<string, string>();
  if (allIds.length === 0) return mimeMap;

  for (const id of allIds) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, "INVALID_MEDIA_ID", `Invalid media asset ID: ${id}`);
    }
  }

  const assets = await MediaAssetModel.find({
    _id: { $in: allIds },
    workspaceId,
  });

  if (assets.length !== allIds.length) {
    throw new AppError(
      403,
      "FORBIDDEN_MEDIA_ASSET",
      "One or more media assets do not belong to this workspace.",
    );
  }

  for (const asset of assets) {
    mimeMap.set(String(asset._id), asset.mimeType);
  }

  return mimeMap;
}

async function buildPostSummaries(posts: PostDocument[]): Promise<PostSummary[]> {
  if (posts.length === 0) return [];

  const postIds = posts.map((p) => p._id);
  const variants = await PostVariantModel.find({ postId: { $in: postIds } }).sort({
    createdAt: 1,
  });

  const allMediaIds = Array.from(
    new Set(variants.flatMap((v) => v.mediaAssetIds.map((id) => String(id)))),
  );
  const mediaAssets =
    allMediaIds.length > 0 ? await MediaAssetModel.find({ _id: { $in: allMediaIds } }) : [];
  const mimeMap = new Map<string, string>();
  for (const asset of mediaAssets) {
    mimeMap.set(String(asset._id), asset.mimeType);
  }

  const variantsByPost = new Map<string, PostVariantSummary[]>();
  for (const v of variants) {
    const key = String(v.postId);
    const mediaIds = v.mediaAssetIds.map((id) => String(id));
    const mediaMimeTypes = mediaIds.map((id) => mimeMap.get(id) ?? "image/png");
    const fullCaption =
      v.hashtags.length > 0 ? `${v.caption}\n${v.hashtags.join(" ")}`.trim() : v.caption;
    const validationErrors = validateVariantAgainstPlatformRules({
      provider: v.provider,
      caption: fullCaption,
      mediaMimeTypes,
    });

    const summary: PostVariantSummary = {
      id: String(v._id),
      postId: key,
      socialAccountId: v.socialAccountId ? String(v.socialAccountId) : null,
      provider: v.provider,
      caption: v.caption,
      hashtags: v.hashtags,
      mediaAssetIds: mediaIds,
      status: v.status,
      providerPostId: v.providerPostId,
      publishedAt: v.publishedAt ? v.publishedAt.toISOString() : null,
      lastError: v.lastError,
      attemptCount: v.attemptCount,
      validationErrors,
    };

    const list = variantsByPost.get(key) ?? [];
    list.push(summary);
    variantsByPost.set(key, list);
  }

  return posts.map((post) => ({
    id: String(post._id),
    workspaceId: String(post.workspaceId),
    createdBy: String(post.createdBy),
    title: post.title,
    internalNotes: post.internalNotes,
    status: post.status,
    scheduledAt: post.scheduledAt ? post.scheduledAt.toISOString() : null,
    timezone: post.timezone,
    approvalRequired: post.approvalRequired,
    approvedBy: post.approvedBy ? String(post.approvedBy) : null,
    approvedAt: post.approvedAt ? post.approvedAt.toISOString() : null,
    variants: variantsByPost.get(String(post._id)) ?? [],
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  }));
}

export async function listWorkspacePosts(
  workspaceId: string,
  statusFilter?: string,
): Promise<PostSummary[]> {
  const query: Record<string, unknown> = { workspaceId };
  if (statusFilter?.trim()) {
    query.status = statusFilter.trim();
  }
  const posts = await PostModel.find(query).sort({ createdAt: -1 }).limit(50);
  return buildPostSummaries(posts);
}

export async function createWorkspacePost(
  workspaceId: string,
  userId: string,
  input: CreatePostInput,
): Promise<PostSummary> {
  await resolveWorkspaceMediaMimeMap(workspaceId, input.variants);

  const post = await PostModel.create({
    workspaceId,
    createdBy: userId,
    title: input.title,
    internalNotes: input.internalNotes,
    status: "draft",
    scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
    timezone: input.timezone,
    approvalRequired: input.approvalRequired,
  });

  await PostVariantModel.insertMany(
    input.variants.map((v) => ({
      postId: post._id,
      workspaceId,
      socialAccountId: v.socialAccountId ? new mongoose.Types.ObjectId(v.socialAccountId) : null,
      provider: v.provider,
      caption: v.caption,
      hashtags: v.hashtags,
      mediaAssetIds: v.mediaAssetIds.map((id) => new mongoose.Types.ObjectId(id)),
      status: "draft",
    })),
  );

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "post.created",
    resourceType: "post",
    resourceId: String(post._id),
    metadata: { title: post.title, variantCount: input.variants.length },
  });

  const [summary] = await buildPostSummaries([post]);
  return summary!;
}

export async function updateWorkspacePost(
  workspaceId: string,
  postId: string,
  userId: string,
  input: UpdatePostInput,
): Promise<PostSummary> {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
  }

  const post = await PostModel.findOne({ _id: postId, workspaceId });
  if (!post) {
    throw new AppError(404, "POST_NOT_FOUND", "Post not found in this workspace.");
  }

  if (post.status === "published" || post.status === "processing") {
    throw new AppError(400, "POST_LOCKED", `Cannot edit a post in "${post.status}" state.`);
  }

  if (input.title !== undefined) post.title = input.title;
  if (input.internalNotes !== undefined) post.internalNotes = input.internalNotes;
  if (input.approvalRequired !== undefined) post.approvalRequired = input.approvalRequired;
  if (input.timezone !== undefined) post.timezone = input.timezone;
  if (input.scheduledAt !== undefined) {
    post.scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;
  }

  // Editing content resets approval back to draft
  if (post.status === "approved" || post.status === "awaiting_approval") {
    post.status = "draft";
    post.approvedBy = null;
    post.approvedAt = null;
  }

  await post.save();

  if (input.variants) {
    await resolveWorkspaceMediaMimeMap(workspaceId, input.variants);
    await PostVariantModel.deleteMany({ postId: post._id, workspaceId });
    await PostVariantModel.insertMany(
      input.variants.map((v) => ({
        postId: post._id,
        workspaceId,
        socialAccountId: v.socialAccountId ? new mongoose.Types.ObjectId(v.socialAccountId) : null,
        provider: v.provider,
        caption: v.caption,
        hashtags: v.hashtags,
        mediaAssetIds: v.mediaAssetIds.map((id) => new mongoose.Types.ObjectId(id)),
        status: "draft",
      })),
    );
  }

  const [summary] = await buildPostSummaries([post]);
  return summary!;
}

export async function submitPostForApproval(
  workspaceId: string,
  postId: string,
  userId: string,
): Promise<PostSummary> {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
  }

  const post = await PostModel.findOne({ _id: postId, workspaceId });
  if (!post) {
    throw new AppError(404, "POST_NOT_FOUND", "Post not found in this workspace.");
  }

  const [summary] = await buildPostSummaries([post]);
  const invalidVariants = summary!.variants.filter((v) => v.validationErrors.length > 0);
  if (invalidVariants.length > 0) {
    throw new AppError(
      400,
      "PLATFORM_VALIDATION_FAILED",
      invalidVariants.flatMap((v) => v.validationErrors).join(" "),
      {
        variants: invalidVariants.map((v) => ({
          provider: v.provider,
          errors: v.validationErrors,
        })),
      },
    );
  }

  post.status = "awaiting_approval";
  await post.save();
  await PostVariantModel.updateMany(
    { postId: post._id, workspaceId },
    { $set: { status: "awaiting_approval" } },
  );

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "post.submitted_for_approval",
    resourceType: "post",
    resourceId: String(post._id),
  });

  await createWorkspaceNotification({
    workspaceId,
    title: "Post awaiting approval",
    message: `"${post.title}" was submitted for approval.`,
    type: "approval",
    postId: post._id,
  });

  const [updated] = await buildPostSummaries([post]);
  return updated!;
}

export async function approveWorkspacePost(
  workspaceId: string,
  postId: string,
  approverUserId: string,
): Promise<PostSummary> {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
  }

  const post = await PostModel.findOne({ _id: postId, workspaceId });
  if (!post) {
    throw new AppError(404, "POST_NOT_FOUND", "Post not found in this workspace.");
  }

  const [summary] = await buildPostSummaries([post]);
  const invalidVariants = summary!.variants.filter((v) => v.validationErrors.length > 0);
  if (invalidVariants.length > 0) {
    throw new AppError(
      400,
      "PLATFORM_VALIDATION_FAILED",
      invalidVariants.flatMap((v) => v.validationErrors).join(" "),
    );
  }

  post.status = "approved";
  post.approvedBy = new mongoose.Types.ObjectId(approverUserId);
  post.approvedAt = new Date();
  await post.save();
  await PostVariantModel.updateMany(
    { postId: post._id, workspaceId },
    { $set: { status: "approved" } },
  );

  await recordAuditLog({
    workspaceId,
    actorUserId: approverUserId,
    action: "post.approved",
    resourceType: "post",
    resourceId: String(post._id),
  });

  await createWorkspaceNotification({
    workspaceId,
    title: "Post approved",
    message: `"${post.title}" was approved and is ready to schedule.`,
    type: "approval",
    postId: post._id,
  });

  const [updated] = await buildPostSummaries([post]);
  return updated!;
}

export async function rejectWorkspacePost(
  workspaceId: string,
  postId: string,
  reviewerUserId: string,
  notes?: string,
): Promise<PostSummary> {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
  }

  const post = await PostModel.findOne({ _id: postId, workspaceId });
  if (!post) {
    throw new AppError(404, "POST_NOT_FOUND", "Post not found in this workspace.");
  }

  post.status = "draft";
  post.approvedBy = null;
  post.approvedAt = null;
  if (notes?.trim()) {
    post.internalNotes = notes.trim();
  }
  await post.save();
  await PostVariantModel.updateMany(
    { postId: post._id, workspaceId },
    { $set: { status: "draft" } },
  );

  await recordAuditLog({
    workspaceId,
    actorUserId: reviewerUserId,
    action: "post.returned_to_draft",
    resourceType: "post",
    resourceId: String(post._id),
  });

  const [updated] = await buildPostSummaries([post]);
  return updated!;
}

export async function deleteWorkspacePost(
  workspaceId: string,
  postId: string,
  actorUserId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
  }

  const post = await PostModel.findOne({ _id: postId, workspaceId });
  if (!post) {
    throw new AppError(404, "POST_NOT_FOUND", "Post not found in this workspace.");
  }

  await PostVariantModel.deleteMany({ postId: post._id, workspaceId });
  await PostModel.deleteOne({ _id: post._id, workspaceId });

  await recordAuditLog({
    workspaceId,
    actorUserId,
    action: "post.deleted",
    resourceType: "post",
    resourceId: String(post._id),
  });
}

export type { PostVariantDocument };
