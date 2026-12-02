import {
  validateVariantAgainstPlatformRules,
  type PostStatus,
  type PostSummary,
  type PublishJobSummary,
} from "@socialmax/shared";
import { Queue } from "bullmq";
import { Redis } from "ioredis";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { AppError } from "../../middleware/errorHandler.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel, type PostVariantDocument } from "../../models/PostVariant.js";
import { PublishJobModel, type PublishJobDocument } from "../../models/PublishJob.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";
import { SocialCredentialModel } from "../../models/SocialCredential.js";
import { recordAuditLog } from "../../utils/audit.js";
import { decryptSecret } from "../../utils/tokenEncryption.js";
import { listWorkspacePosts } from "../posts/posts.service.js";

export const PUBLISH_QUEUE_NAME = "socialmax-publishing";

export class PublishExecutionError extends Error {
  public readonly transient: boolean;
  public readonly code: string;

  constructor(code: string, message: string, transient: boolean) {
    super(message);
    this.name = "PublishExecutionError";
    this.code = code;
    this.transient = transient;
  }
}

export interface PlatformPublishExecutor {
  publishVariant(input: {
    variant: PostVariantDocument;
    providerAccountId: string;
    accessToken: string;
  }): Promise<{ providerPostId: string; publishedAt: Date }>;
}

export class DefaultPlatformPublishExecutor implements PlatformPublishExecutor {
  async publishVariant(input: {
    variant: PostVariantDocument;
    providerAccountId: string;
    accessToken: string;
  }): Promise<{ providerPostId: string; publishedAt: Date }> {
    throw new PublishExecutionError(
      "LIVE_PUBLISH_REQUIRES_APPROVED_APP",
      `Live publishing for "${input.variant.provider}" (account ${input.providerAccountId}) requires verified app approval and media delivery URLs.`,
      false,
    );
  }
}

export function toPublishJobSummary(doc: PublishJobDocument): PublishJobSummary {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    postId: String(doc.postId),
    postVariantId: String(doc.postVariantId),
    provider: doc.provider,
    scheduledAt: doc.scheduledAt.toISOString(),
    status: doc.status,
    idempotencyKey: doc.idempotencyKey,
    attempts: doc.attempts,
    maxAttempts: doc.maxAttempts,
    lastError: doc.lastError,
    isTransientError: doc.isTransientError,
    providerPostId: doc.providerPostId,
    queueMode: doc.queueMode,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function computeParentPostStatus(variantStatuses: PostStatus[]): PostStatus {
  if (variantStatuses.length === 0) return "draft";
  const allPublished = variantStatuses.every((s) => s === "published");
  if (allPublished) return "published";

  const somePublished = variantStatuses.some((s) => s === "published");
  const anyProcessing = variantStatuses.some((s) => s === "processing");
  const anyScheduled = variantStatuses.some((s) => s === "scheduled");

  if (anyProcessing) return "processing";
  if (anyScheduled) return "scheduled";
  if (somePublished) return "partially_published";
  if (variantStatuses.every((s) => s === "cancelled")) return "cancelled";
  if (variantStatuses.some((s) => s === "failed")) return "failed";
  return variantStatuses[0]!;
}

async function recomputeAndSaveParentPostStatus(postId: mongoose.Types.ObjectId): Promise<void> {
  const variants = await PostVariantModel.find({ postId });
  const nextStatus = computeParentPostStatus(variants.map((v) => v.status));
  await PostModel.updateOne({ _id: postId }, { $set: { status: nextStatus } });
}

async function tryEnqueueBullMqJob(
  jobId: string,
  idempotencyKey: string,
  delayMs: number,
): Promise<"bullmq_redis" | "dev_fallback"> {
  if (!env.REDIS_URL) {
    if (env.NODE_ENV === "production" || !env.ENABLE_DEV_QUEUE_FALLBACK) {
      throw new AppError(
        503,
        "QUEUE_UNAVAILABLE",
        "REDIS_URL is required for durable scheduled publishing.",
      );
    }
    return "dev_fallback";
  }

  const connection = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    connectTimeout: 800,
    retryStrategy: () => null,
  });
  connection.on("error", () => undefined);

  try {
    await connection.connect();
    await connection.ping();
    const queue = new Queue(PUBLISH_QUEUE_NAME, { connection });
    await queue.add(
      "publish-variant",
      { publishJobId: jobId },
      {
        jobId: idempotencyKey,
        delay: Math.max(0, delayMs),
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: 100,
      },
    );
    await queue.close();
    await connection.quit();
    return "bullmq_redis";
  } catch (err) {
    connection.disconnect();
    if (env.NODE_ENV === "production" || !env.ENABLE_DEV_QUEUE_FALLBACK) {
      throw new AppError(
        503,
        "QUEUE_UNAVAILABLE",
        err instanceof Error ? err.message : "Redis queue is unavailable.",
      );
    }
    logger.warn("Redis unreachable during schedule; falling back to local dev mode");
    return "dev_fallback";
  }
}

export async function executePublishJob(
  publishJobId: string,
  executor: PlatformPublishExecutor = new DefaultPlatformPublishExecutor(),
): Promise<PublishJobSummary> {
  const job = await PublishJobModel.findOneAndUpdate(
    { _id: publishJobId, status: { $in: ["queued", "processing"] } },
    { $set: { status: "processing" }, $inc: { attempts: 1 } },
    { new: true },
  );

  if (!job) {
    const existing = await PublishJobModel.findById(publishJobId);
    if (!existing) {
      throw new AppError(404, "PUBLISH_JOB_NOT_FOUND", "Publish job not found.");
    }
    return toPublishJobSummary(existing);
  }

  const variant = await PostVariantModel.findById(job.postVariantId);
  if (!variant) {
    job.status = "failed";
    job.lastError = "PostVariant no longer exists.";
    job.isTransientError = false;
    await job.save();
    return toPublishJobSummary(job);
  }

  // Idempotency guard: never publish the same variant twice
  if (variant.status === "published" || variant.providerPostId) {
    job.status = "completed";
    job.providerPostId = variant.providerPostId;
    await job.save();
    await recomputeAndSaveParentPostStatus(job.postId);
    return toPublishJobSummary(job);
  }

  variant.status = "processing";
  variant.attemptCount += 1;
  await variant.save();

  try {
    const accountQuery = variant.socialAccountId
      ? {
          _id: variant.socialAccountId,
          workspaceId: job.workspaceId,
          connectionStatus: "connected",
        }
      : { workspaceId: job.workspaceId, provider: variant.provider, connectionStatus: "connected" };

    const account = await SocialAccountModel.findOne(accountQuery);
    if (!account) {
      throw new PublishExecutionError(
        "NO_CONNECTED_ACCOUNT",
        `No connected "${variant.provider}" account found for this workspace.`,
        false,
      );
    }

    const cred = await SocialCredentialModel.findOne({
      socialAccountId: account._id,
      workspaceId: job.workspaceId,
    });
    if (!cred) {
      throw new PublishExecutionError(
        "MISSING_CREDENTIALS",
        `Encrypted credentials missing for account "${account.displayName}". Please reconnect.`,
        false,
      );
    }

    const accessToken = decryptSecret(cred.encryptedAccessToken);
    const result = await executor.publishVariant({
      variant,
      providerAccountId: account.providerAccountId,
      accessToken,
    });

    variant.status = "published";
    variant.providerPostId = result.providerPostId;
    variant.publishedAt = result.publishedAt;
    variant.lastError = null;
    await variant.save();

    job.status = "completed";
    job.providerPostId = result.providerPostId;
    job.lastError = null;
    job.isTransientError = null;
    await job.save();
  } catch (err) {
    const isTransient = err instanceof PublishExecutionError ? err.transient : false;
    const message = err instanceof Error ? err.message : "Publishing failed.";

    job.lastError = message;
    job.isTransientError = isTransient;

    if (isTransient && job.attempts < job.maxAttempts) {
      job.status = "queued";
      variant.status = "scheduled";
    } else {
      job.status = "failed";
      variant.status = "failed";
    }
    variant.lastError = message;
    await variant.save();
    await job.save();
  }

  await recomputeAndSaveParentPostStatus(job.postId);
  return toPublishJobSummary(job);
}

async function assertPostReadyToPublish(workspaceId: string, postId: string) {
  if (!mongoose.isValidObjectId(postId)) {
    throw new AppError(400, "INVALID_POST_ID", "Invalid post ID.");
  }

  const post = await PostModel.findOne({ _id: postId, workspaceId });
  if (!post) {
    throw new AppError(404, "POST_NOT_FOUND", "Post not found in this workspace.");
  }

  if (post.status === "published" || post.status === "processing") {
    throw new AppError(400, "ALREADY_PUBLISHED", `Post is already in "${post.status}" state.`);
  }

  if (post.approvalRequired && post.status !== "approved") {
    throw new AppError(
      400,
      "APPROVAL_REQUIRED",
      "This post requires Owner or Admin approval before scheduling or publishing.",
    );
  }

  const variants = await PostVariantModel.find({ postId: post._id, workspaceId });
  if (variants.length === 0) {
    throw new AppError(400, "NO_VARIANTS", "Post must have at least one platform variant.");
  }

  const allMediaIds = variants.flatMap((v) => v.mediaAssetIds);
  const assets =
    allMediaIds.length > 0 ? await MediaAssetModel.find({ _id: { $in: allMediaIds } }) : [];
  const mimeMap = new Map(assets.map((a) => [String(a._id), a.mimeType]));

  for (const v of variants) {
    const errs = validateVariantAgainstPlatformRules({
      provider: v.provider,
      caption: v.caption,
      mediaMimeTypes: v.mediaAssetIds.map((id) => mimeMap.get(String(id)) ?? "image/png"),
    });
    if (errs.length > 0) {
      throw new AppError(400, "PLATFORM_VALIDATION_FAILED", errs.join(" "));
    }
  }

  return { post, variants };
}

export async function scheduleWorkspacePost(
  workspaceId: string,
  postId: string,
  userId: string,
  scheduledAtIso: string,
): Promise<{ post: PostSummary; jobs: PublishJobSummary[] }> {
  const { post, variants } = await assertPostReadyToPublish(workspaceId, postId);
  const scheduledDate = new Date(scheduledAtIso);
  const delayMs = scheduledDate.getTime() - Date.now();

  post.status = "scheduled";
  post.scheduledAt = scheduledDate;
  await post.save();

  const createdJobs: PublishJobSummary[] = [];
  for (const variant of variants) {
    variant.status = "scheduled";
    await variant.save();

    const idempotencyKey = `${String(variant._id)}:${scheduledDate.toISOString()}`;
    const existing = await PublishJobModel.findOne({ idempotencyKey });
    if (existing) {
      createdJobs.push(toPublishJobSummary(existing));
      continue;
    }

    const tempJobId = new mongoose.Types.ObjectId();
    const queueMode = await tryEnqueueBullMqJob(String(tempJobId), idempotencyKey, delayMs);

    const job = await PublishJobModel.create({
      _id: tempJobId,
      workspaceId,
      postId: post._id,
      postVariantId: variant._id,
      provider: variant.provider,
      scheduledAt: scheduledDate,
      status: "queued",
      idempotencyKey,
      queueMode,
    });
    createdJobs.push(toPublishJobSummary(job));
  }

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "post.scheduled",
    resourceType: "post",
    resourceId: String(post._id),
    metadata: { scheduledAt: scheduledDate.toISOString(), jobCount: createdJobs.length },
  });

  const allPosts = await listWorkspacePosts(workspaceId);
  const updatedPost = allPosts.find((p) => p.id === String(post._id))!;
  return { post: updatedPost, jobs: createdJobs };
}

export async function publishWorkspacePostNow(
  workspaceId: string,
  postId: string,
  userId: string,
  executor?: PlatformPublishExecutor,
): Promise<{ post: PostSummary; jobs: PublishJobSummary[] }> {
  const { post, variants } = await assertPostReadyToPublish(workspaceId, postId);
  const now = new Date();

  const jobs: PublishJobSummary[] = [];
  for (const variant of variants) {
    const idempotencyKey = `${String(variant._id)}:now:${now.getTime()}`;
    const job = await PublishJobModel.create({
      workspaceId,
      postId: post._id,
      postVariantId: variant._id,
      provider: variant.provider,
      scheduledAt: now,
      status: "queued",
      idempotencyKey,
      queueMode: "dev_fallback",
    });

    const executed = await executePublishJob(String(job._id), executor);
    jobs.push(executed);
  }

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "post.publish_triggered",
    resourceType: "post",
    resourceId: String(post._id),
    metadata: { jobCount: jobs.length },
  });

  const allPosts = await listWorkspacePosts(workspaceId);
  const updatedPost = allPosts.find((p) => p.id === String(post._id))!;
  return { post: updatedPost, jobs };
}

export async function cancelWorkspacePostSchedule(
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

  await PublishJobModel.updateMany(
    { postId: post._id, workspaceId, status: "queued" },
    { $set: { status: "cancelled" } },
  );

  post.status = "cancelled";
  await post.save();

  await PostVariantModel.updateMany(
    { postId: post._id, workspaceId, status: "scheduled" },
    { $set: { status: "cancelled" } },
  );

  await recordAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "post.schedule_cancelled",
    resourceType: "post",
    resourceId: String(post._id),
  });

  const allPosts = await listWorkspacePosts(workspaceId);
  return allPosts.find((p) => p.id === String(post._id))!;
}

export async function listWorkspacePublishJobs(workspaceId: string): Promise<PublishJobSummary[]> {
  const jobs = await PublishJobModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(50);
  return jobs.map(toPublishJobSummary);
}
