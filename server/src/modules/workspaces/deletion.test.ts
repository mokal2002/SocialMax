import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { AuditLogModel } from "../../models/AuditLog.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { PostModel } from "../../models/Post.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";

describe("Phase 13: NoSQL Sanitization & Workspace Data Deletion", () => {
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
      PostModel.deleteMany({}),
      MediaAssetModel.deleteMany({}),
      AuditLogModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("strips NoSQL operator keys from inputs and cascades Owner-only workspace deletion", async () => {
    const alice = request.agent(app);
    const bob = request.agent(app);

    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@sec.test",
      password: "Password123!",
      workspaceName: "Alice Sec",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const bobReg = await bob.post("/api/v1/auth/register").send({
      name: "Bob",
      email: "bob@sec.test",
      password: "Password123!",
      workspaceName: "Bob Sec",
    });
    const bobCsrf = bobReg.body.csrfToken as string;

    // NoSQL operator injection attempt in login email fails validation cleanly
    const nosqlLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: { $gt: "" }, password: "x" });
    expect(nosqlLogin.status).toBe(400);

    // Add Bob as admin; Admin cannot delete workspace (Owner only)
    await alice
      .post(`/api/v1/workspaces/${wsId}/members`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ email: "bob@sec.test", role: "admin" });

    const adminDelete = await bob.delete(`/api/v1/workspaces/${wsId}`).set("X-CSRF-Token", bobCsrf);
    expect(adminDelete.status).toBe(403);

    // Create a post in workspace and verify Owner deletion cascades all workspace data
    await PostModel.create({
      workspaceId: wsId,
      createdBy: aliceReg.body.user.id,
      title: "Temp Post",
      status: "draft",
    });

    const ownerDelete = await alice
      .delete(`/api/v1/workspaces/${wsId}`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(ownerDelete.status).toBe(200);
    expect(ownerDelete.body.deleted).toBe(true);

    expect(await WorkspaceModel.findById(wsId)).toBeNull();
    expect(await PostModel.countDocuments({ workspaceId: wsId })).toBe(0);
    expect(await WorkspaceMemberModel.countDocuments({ workspaceId: wsId })).toBe(0);
  });
});
