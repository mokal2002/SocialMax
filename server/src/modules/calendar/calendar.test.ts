import { NotificationSummarySchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { NotificationModel } from "../../models/Notification.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel } from "../../models/PostVariant.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";

describe("Phase 10: Calendar Rescheduling & Notifications API", () => {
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
      PostVariantModel.deleteMany({}),
      NotificationModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("reschedules posts via calendar endpoint and tracks approval notifications", async () => {
    const alice = request.agent(app);
    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@calendar.test",
      password: "Password123!",
      workspaceName: "Alice Cal",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const csrf = aliceReg.body.csrfToken as string;

    const createRes = await alice
      .post(`/api/v1/workspaces/${wsId}/posts`)
      .set("X-CSRF-Token", csrf)
      .send({
        title: "Calendar Post",
        approvalRequired: true,
        variants: [{ provider: "linkedin", caption: "Hello calendar", hashtags: [] }],
      });
    const postId = createRes.body.post.id as string;

    await alice
      .post(`/api/v1/workspaces/${wsId}/posts/${postId}/submit-approval`)
      .set("X-CSRF-Token", csrf);

    const newTime = "2026-12-10T14:30:00.000Z";
    const reschedRes = await alice
      .patch(`/api/v1/workspaces/${wsId}/calendar/${postId}/reschedule`)
      .set("X-CSRF-Token", csrf)
      .send({ scheduledAt: newTime });

    expect(reschedRes.status).toBe(200);
    expect(reschedRes.body.post.scheduledAt).toBe(newTime);

    const calRes = await alice.get(`/api/v1/workspaces/${wsId}/calendar?provider=linkedin`);
    expect(calRes.status).toBe(200);
    expect(calRes.body.posts).toHaveLength(1);

    const notifRes = await alice.get(`/api/v1/workspaces/${wsId}/notifications`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications.length).toBeGreaterThanOrEqual(1);
    const notif = NotificationSummarySchema.parse(notifRes.body.notifications[0]);
    expect(notif.postId).toBe(postId);
    expect(notif.readAt).toBeNull();

    const readRes = await alice
      .post(`/api/v1/workspaces/${wsId}/notifications/${notif.id}/read`)
      .set("X-CSRF-Token", csrf);
    expect(readRes.status).toBe(200);
    expect(readRes.body.notification.readAt).toBeTruthy();
  });
});
