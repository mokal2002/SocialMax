import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel } from "../../models/PostVariant.js";
import { PublishJobModel } from "../../models/PublishJob.js";
import { SessionModel } from "../../models/Session.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";
import { SocialCredentialModel } from "../../models/SocialCredential.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import { encryptSecret } from "../../utils/tokenEncryption.js";
import {
  executePublishJob,
  PublishExecutionError,
  publishWorkspacePostNow,
  type PlatformPublishExecutor,
} from "./publishing.service.js";

describe("Phase 9: Publishing Queue, Idempotency, Partial Success & Retries", () => {
  const app = createApp();
  let mongoServer: MongoMemoryServer | undefined;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  }, 60000);

  beforeEach(async () => {
    await Promise.all([
      UserModel.deleteMany({}),
      SessionModel.deleteMany({}),
      WorkspaceModel.deleteMany({}),
      WorkspaceMemberModel.deleteMany({}),
      MediaAssetModel.deleteMany({}),
      PostModel.deleteMany({}),
      PostVariantModel.deleteMany({}),
      PublishJobModel.deleteMany({}),
      SocialAccountModel.deleteMany({}),
      SocialCredentialModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("enforces approval gate, schedules and cancels posts, prevents duplicate publishes, and tracks partial success", async () => {
    const alice = request.agent(app);
    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@publish.test",
      password: "Password123!",
      workspaceName: "Alice Pub",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceUserId = aliceReg.body.user.id as string;
    const csrf = aliceReg.body.csrfToken as string;

    const img = await MediaAssetModel.create({
      workspaceId: wsId,
      createdBy: aliceUserId,
      provider: "local_demo",
      providerFileId: "alice/pic.png",
      name: "pic.png",
      mimeType: "image/png",
      sizeBytes: 500,
    });

    const createRes = await alice
      .post(`/api/v1/workspaces/${wsId}/posts`)
      .set("X-CSRF-Token", csrf)
      .send({
        title: "Multi-platform Release",
        approvalRequired: true,
        variants: [
          { provider: "linkedin", caption: "LinkedIn update", hashtags: [] },
          {
            provider: "instagram",
            caption: "IG update",
            hashtags: [],
            mediaAssetIds: [String(img._id)],
          },
        ],
      });
    const postId = createRes.body.post.id as string;

    // Cannot schedule before approval
    const futureIso = new Date(Date.now() + 3600_000).toISOString();
    const unapprovedSchedule = await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${postId}/schedule`)
      .set("X-CSRF-Token", csrf)
      .send({ scheduledAt: futureIso });
    expect(unapprovedSchedule.status).toBe(400);
    expect(unapprovedSchedule.body.error.code).toBe("APPROVAL_REQUIRED");

    // Submit & approve
    await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${postId}/submit-approval`)
      .set("X-CSRF-Token", csrf);
    await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${postId}/approve`)
      .set("X-CSRF-Token", csrf);

    // Schedule succeeds
    const scheduleRes = await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${postId}/schedule`)
      .set("X-CSRF-Token", csrf)
      .send({ scheduledAt: futureIso });
    expect(scheduleRes.status).toBe(200);
    expect(scheduleRes.body.post.status).toBe("scheduled");
    expect(scheduleRes.body.jobs).toHaveLength(2);

    // Cancel schedule
    const cancelRes = await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${postId}/cancel-schedule`)
      .set("X-CSRF-Token", csrf);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.post.status).toBe("cancelled");

    // Connect LinkedIn + Instagram accounts with encrypted credentials for publish test
    const liAcc = await SocialAccountModel.create({
      workspaceId: wsId,
      provider: "linkedin",
      providerAccountId: "li_1",
      displayName: "Alice LI",
      accountType: "Member",
      capabilities: {
        textPublishing: true,
        imagePublishing: true,
        videoPublishing: false,
        carouselPublishing: false,
        scheduledPublishing: false,
        analytics: false,
        comments: false,
        messages: false,
        replies: false,
      },
      connectionStatus: "connected",
    });
    await SocialCredentialModel.create({
      socialAccountId: liAcc._id,
      workspaceId: wsId,
      encryptedAccessToken: encryptSecret("li_token"),
    });

    const igAcc = await SocialAccountModel.create({
      workspaceId: wsId,
      provider: "instagram",
      providerAccountId: "ig_1",
      displayName: "Alice IG",
      accountType: "Business",
      capabilities: {
        textPublishing: false,
        imagePublishing: true,
        videoPublishing: true,
        carouselPublishing: true,
        scheduledPublishing: true,
        analytics: true,
        comments: true,
        messages: false,
        replies: true,
      },
      connectionStatus: "connected",
    });
    await SocialCredentialModel.create({
      socialAccountId: igAcc._id,
      workspaceId: wsId,
      encryptedAccessToken: encryptSecret("ig_token"),
    });

    // Re-approve post for publish-now
    await PostModel.updateOne({ _id: postId }, { $set: { status: "approved" } });

    const publishSpy = vi.fn(async ({ variant }: { variant: { provider: string } }) => {
      if (variant.provider === "linkedin") {
        return { providerPostId: "li_post_999", publishedAt: new Date() };
      }
      throw new PublishExecutionError("META_POLICY_ERROR", "Missing media delivery URL", false);
    });

    const partialExecutor: PlatformPublishExecutor = {
      publishVariant: publishSpy,
    };

    const pubRes = await publishWorkspacePostNow(wsId, postId, aliceUserId, partialExecutor);
    expect(pubRes.post.status).toBe("partially_published");
    expect(pubRes.jobs).toHaveLength(2);
    expect(publishSpy).toHaveBeenCalledTimes(2);

    // Idempotency: re-running completed LinkedIn job does NOT call provider again
    const liJob = pubRes.jobs.find((j) => j.provider === "linkedin")!;
    await executePublishJob(liJob.id, partialExecutor);
    expect(publishSpy).toHaveBeenCalledTimes(2);

    // Transient failure stays queued for retry while attempts < maxAttempts
    const transientPost = await PostModel.create({
      workspaceId: wsId,
      createdBy: aliceUserId,
      title: "Retry Test",
      status: "approved",
      approvalRequired: false,
    });
    const transientVariant = await PostVariantModel.create({
      postId: transientPost._id,
      workspaceId: wsId,
      provider: "linkedin",
      caption: "Hello retry",
      status: "approved",
    });
    const transientJob = await PublishJobModel.create({
      workspaceId: wsId,
      postId: transientPost._id,
      postVariantId: transientVariant._id,
      provider: "linkedin",
      scheduledAt: new Date(),
      status: "queued",
      idempotencyKey: `retry:${String(transientVariant._id)}`,
    });

    const transientExecutor: PlatformPublishExecutor = {
      publishVariant: async () => {
        throw new PublishExecutionError("RATE_LIMIT", "429 Too Many Requests", true);
      },
    };
    const afterAttempt1 = await executePublishJob(String(transientJob._id), transientExecutor);
    expect(afterAttempt1.status).toBe("queued");
    expect(afterAttempt1.isTransientError).toBe(true);
    expect(afterAttempt1.attempts).toBe(1);
  });
});
