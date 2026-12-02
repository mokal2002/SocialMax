import { AutomationRunSummarySchema, AutomationSummarySchema } from "@socialmax/shared";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { AutomationModel } from "../../models/Automation.js";
import { AutomationRunModel } from "../../models/AutomationRun.js";
import { PostModel } from "../../models/Post.js";
import { PostVariantModel } from "../../models/PostVariant.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";

describe("Phase 12: Automations, Approval Default, Pause & Run History", () => {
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
      AutomationModel.deleteMany({}),
      AutomationRunModel.deleteMany({}),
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

  it("defaults to human approval, blocks editors from auto_publish, and skips paused runs", async () => {
    const alice = request.agent(app);
    const bob = request.agent(app);

    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice Owner",
      email: "alice@auto.test",
      password: "Password123!",
      workspaceName: "Alice Auto",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const bobReg = await bob.post("/api/v1/auth/register").send({
      name: "Bob Editor",
      email: "bob@auto.test",
      password: "Password123!",
      workspaceName: "Bob Auto",
    });
    const bobCsrf = bobReg.body.csrfToken as string;

    await alice
      .post(`/api/v1/workspaces/${wsId}/members`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ email: "bob@auto.test", role: "editor" });

    // Editor cannot create auto_publish automation
    const editorAutoPub = await bob
      .post(`/api/v1/workspaces/${wsId}/automations`)
      .set("X-CSRF-Token", bobCsrf)
      .send({
        name: "Unsafe Auto",
        topic: "Daily tips",
        platforms: ["linkedin"],
        approvalMode: "auto_publish",
      });
    expect(editorAutoPub.status).toBe(403);
    expect(editorAutoPub.body.error.code).toBe("INSUFFICIENT_ROLE");

    // Editor can create default approval_required automation
    const createRes = await bob
      .post(`/api/v1/workspaces/${wsId}/automations`)
      .set("X-CSRF-Token", bobCsrf)
      .send({
        name: "Weekly Tips",
        topic: "Creator productivity habits",
        platforms: ["linkedin"],
      });
    expect(createRes.status).toBe(201);
    const automation = AutomationSummarySchema.parse(createRes.body.automation);
    expect(automation.approvalMode).toBe("approval_required");

    // Run active automation -> generates awaiting_approval post
    const runRes = await alice
      .post(`/api/v1/workspaces/${wsId}/automations/${automation.id}/run-now`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(runRes.status).toBe(200);
    const run = AutomationRunSummarySchema.parse(runRes.body.run);
    expect(run.status).toBe("completed");
    expect(run.generatedPostId).toBeTruthy();

    const generatedPost = await PostModel.findById(run.generatedPostId);
    expect(generatedPost?.status).toBe("awaiting_approval");

    // Pause stops future runs
    await alice
      .post(`/api/v1/workspaces/${wsId}/automations/${automation.id}/pause`)
      .set("X-CSRF-Token", aliceCsrf);

    const skippedRes = await alice
      .post(`/api/v1/workspaces/${wsId}/automations/${automation.id}/run-now`)
      .set("X-CSRF-Token", aliceCsrf);
    expect(skippedRes.status).toBe(200);
    expect(skippedRes.body.run.status).toBe("skipped_paused");
    expect(skippedRes.body.run.generatedPostId).toBeNull();
  });
});
