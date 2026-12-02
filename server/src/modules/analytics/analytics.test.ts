import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { AnalyticsSnapshotModel } from "../../models/AnalyticsSnapshot.js";
import { InboxItemModel } from "../../models/InboxItem.js";
import { SessionModel } from "../../models/Session.js";
import { SocialAccountModel } from "../../models/SocialAccount.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";

describe("Phase 11: Analytics Snapshots, CSV Export & Capability-Gated Inbox", () => {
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
      SocialAccountModel.deleteMany({}),
      AnalyticsSnapshotModel.deleteMany({}),
      InboxItemModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("returns verified analytics snapshots, exports CSV, and enforces inbox reply capabilities", async () => {
    const alice = request.agent(app);
    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@analytics.test",
      password: "Password123!",
      workspaceName: "Alice Analytics",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const csrf = aliceReg.body.csrfToken as string;

    const liAcc = await SocialAccountModel.create({
      workspaceId: wsId,
      provider: "linkedin",
      providerAccountId: "li_1",
      displayName: "Alice LinkedIn",
      accountType: "Member",
      capabilities: {
        textPublishing: true,
        imagePublishing: true,
        videoPublishing: false,
        carouselPublishing: false,
        scheduledPublishing: false,
        analytics: false,
        comments: true,
        messages: false,
        replies: false,
      },
      connectionStatus: "connected",
    });

    await AnalyticsSnapshotModel.create({
      workspaceId: wsId,
      socialAccountId: liAcc._id,
      provider: "linkedin",
      metricDate: new Date("2026-12-01T00:00:00.000Z"),
      metrics: { impressions: 1500, reach: 1100, engagements: 95, clicks: 40, followers: 520 },
      source: "LinkedIn API",
      fetchedAt: new Date("2026-12-01T12:00:00.000Z"),
    });

    const analyticsRes = await alice.get(`/api/v1/workspaces/${wsId}/analytics`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.snapshots).toHaveLength(1);
    expect(analyticsRes.body.snapshots[0].source).toBe("LinkedIn API");

    const csvRes = await alice.get(`/api/v1/workspaces/${wsId}/analytics/export.csv`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("2026-12-01,linkedin,1500");

    const inboxItem = await InboxItemModel.create({
      workspaceId: wsId,
      socialAccountId: liAcc._id,
      provider: "linkedin",
      itemType: "comment",
      externalId: "ext_1",
      authorName: "David",
      body: "Great post!",
    });

    // Replying fails when account lacks replies capability
    const blockedReply = await alice
      .post(`/api/v1/workspaces/${wsId}/inbox/${String(inboxItem._id)}/reply`)
      .set("X-CSRF-Token", csrf)
      .send({ replyText: "Thanks David!" });
    expect(blockedReply.status).toBe(403);
    expect(blockedReply.body.error.code).toBe("CAPABILITY_UNAVAILABLE");

    // Resolving still works
    const resolveRes = await alice
      .post(`/api/v1/workspaces/${wsId}/inbox/${String(inboxItem._id)}/resolve`)
      .set("X-CSRF-Token", csrf);
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.status).toBe("resolved");
  });
});
