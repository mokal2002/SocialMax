import { PostSummarySchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel } from "../../models/PostVariant.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";

describe("Phase 7: Posts, Variants, Capability Validation & Approval Workflow", () => {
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
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("persists drafts with distinct platform variants, validates rules, and enforces approval RBAC", async () => {
    const alice = request.agent(app);
    const bob = request.agent(app);

    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice Owner",
      email: "alice@posts.test",
      password: "Password123!",
      workspaceName: "Alice Brand",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const bobReg = await bob.post("/api/v1/auth/register").send({
      name: "Bob Editor",
      email: "bob@posts.test",
      password: "Password123!",
      workspaceName: "Bob Brand",
    });
    const bobWsId = bobReg.body.workspaces[0].id as string;
    const bobCsrf = bobReg.body.csrfToken as string;

    // Invite Bob as editor in Alice's workspace
    await alice
      .post(`/api/v1/workspaces/${wsId}/members`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ email: "bob@posts.test", role: "editor" });

    // Create a media asset in Bob's own workspace and verify Alice's workspace rejects it
    const bobAsset = await MediaAssetModel.create({
      workspaceId: bobWsId,
      createdBy: bobReg.body.user.id,
      provider: "local_demo",
      providerFileId: "bob/file.png",
      name: "bob.png",
      mimeType: "image/png",
      sizeBytes: 100,
    });

    const crossTenantMediaRes = await alice
      .post(`/api/v1/workspaces/${wsId}/posts`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({
        title: "Cross tenant attempt",
        variants: [
          {
            provider: "instagram",
            caption: "Hello",
            hashtags: [],
            mediaAssetIds: [String(bobAsset._id)],
          },
        ],
      });
    expect(crossTenantMediaRes.status).toBe(403);
    expect(crossTenantMediaRes.body.error.code).toBe("FORBIDDEN_MEDIA_ASSET");

    // Create a draft with distinct LinkedIn and Instagram variants (Instagram missing media)
    const draftRes = await bob
      .post(`/api/v1/workspaces/${wsId}/posts`)
      .set("X-CSRF-Token", bobCsrf)
      .send({
        title: "Spring Launch",
        approvalRequired: true,
        variants: [
          { provider: "linkedin", caption: "Longer LinkedIn launch post", hashtags: ["#Launch"] },
          { provider: "instagram", caption: "Short IG caption", hashtags: ["#IG"] },
        ],
      });

    expect(draftRes.status).toBe(201);
    const created = PostSummarySchema.parse(draftRes.body.post);
    expect(created.variants).toHaveLength(2);
    const igVariant = created.variants.find((v) => v.provider === "instagram");
    expect(igVariant?.validationErrors.length).toBeGreaterThan(0);

    // Submitting for approval fails because Instagram lacks media
    const invalidSubmit = await bob
      .post(`/api/v1/workspaces/${wsId}/posts/${created.id}/submit-approval`)
      .set("X-CSRF-Token", bobCsrf);
    expect(invalidSubmit.status).toBe(400);
    expect(invalidSubmit.body.error.code).toBe("PLATFORM_VALIDATION_FAILED");

    // Attach valid workspace image to Instagram variant and update
    const wsImage = await MediaAssetModel.create({
      workspaceId: wsId,
      createdBy: aliceReg.body.user.id,
      provider: "local_demo",
      providerFileId: "alice/hero.png",
      name: "hero.png",
      mimeType: "image/png",
      sizeBytes: 1200,
    });

    const updateRes = await bob
      .patch(`/api/v1/workspaces/${wsId}/posts/${created.id}`)
      .set("X-CSRF-Token", bobCsrf)
      .send({
        variants: [
          { provider: "linkedin", caption: "Longer LinkedIn launch post", hashtags: ["#Launch"] },
          {
            provider: "instagram",
            caption: "Short IG caption",
            hashtags: ["#IG"],
            mediaAssetIds: [String(wsImage._id)],
          },
        ],
      });
    expect(updateRes.status).toBe(200);

    // Now submit for approval succeeds
    const submitRes = await bob
      .post(`/api/v1/workspaces/${wsId}/posts/${created.id}/submit-approval`)
      .set("X-CSRF-Token", bobCsrf);
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.post.status).toBe("awaiting_approval");

    // Editor Bob cannot approve his own post (requires owner/admin)
    const editorApprove = await bob
      .post(`/api/v1/workspaces/${wsId}/posts/${created.id}/approve`)
      .set("X-CSRF-Token", bobCsrf);
    expect(editorApprove.status).toBe(403);
    expect(editorApprove.body.error.code).toBe("INSUFFICIENT_ROLE");

    // Owner Alice approves the post
    const ownerApprove = await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${created.id}/approve`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(ownerApprove.status).toBe(200);
    expect(ownerApprove.body.post.status).toBe("approved");
    expect(ownerApprove.body.post.approvedBy).toBe(aliceReg.body.user.id);
  });
});
