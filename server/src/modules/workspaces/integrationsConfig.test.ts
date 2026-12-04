import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { env } from "../../config/env.js";
import { WorkspaceIntegrationConfigModel } from "../../models/WorkspaceIntegrationConfig.js";

describe("Workspace UI Integration Config API", () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key]?.deleteMany({});
    }
  });

  it("encrypts UI-configured AI, Drive, and Social credentials and wires them into providers", async () => {
    const owner = request.agent(app);
    const editor = request.agent(app);

    const signupOwner = await owner.post("/api/v1/auth/register").send({
      name: "Owner",
      email: "owner-cfg@example.com",
      password: "Password123!",
      workspaceName: "UI Config Workspace",
    });
    const csrf = signupOwner.body.csrfToken as string;
    const wsId = signupOwner.body.workspaces[0].id as string;

    await editor.post("/api/v1/auth/register").send({
      name: "Editor",
      email: "editor-cfg@example.com",
      password: "Password123!",
      workspaceName: "Editor Workspace",
    });

    await owner
      .post(`/api/v1/workspaces/${wsId}/members`)
      .set("x-csrf-token", csrf)
      .send({ email: "editor-cfg@example.com", role: "editor" })
      .expect(201);

    // Editor cannot view or edit secrets
    await editor.get(`/api/v1/workspaces/${wsId}/integrations-config`).expect(403);

    // Save credentials via UI settings endpoint
    const patchRes = await owner
      .patch(`/api/v1/workspaces/${wsId}/integrations-config`)
      .set("x-csrf-token", csrf)
      .send({
        geminiApiKey: "AIzaSyTestSecretKey9999",
        geminiTextModel: "gemini-2.5-flash",
        googleClientId: "google-client-id-123",
        googleClientSecret: "GOCSPX-secret-4321",
        metaAppId: "meta-app-123",
        metaAppSecret: "meta-secret-5678",
      })
      .expect(200);

    // Raw secrets must never be returned in API response
    expect(JSON.stringify(patchRes.body)).not.toContain("AIzaSyTestSecretKey9999");
    expect(JSON.stringify(patchRes.body)).not.toContain("GOCSPX-secret-4321");
    expect(JSON.stringify(patchRes.body)).not.toContain("meta-secret-5678");

    expect(patchRes.body.config.ai.geminiApiKey).toEqual({
      configured: true,
      source: "workspace",
      hint: "••••9999",
    });
    expect(patchRes.body.config.ai.geminiTextModel).toBe("gemini-2.5-flash");
    expect(patchRes.body.config.googleDrive.configured).toBe(true);
    expect(patchRes.body.config.meta.configured).toBe(true);

    // Stored encrypted in MongoDB
    const rawDoc = await WorkspaceIntegrationConfigModel.findOne({ workspaceId: wsId });
    expect(rawDoc?.encryptedGeminiApiKey).toBeTruthy();
    expect(rawDoc?.encryptedGeminiApiKey).not.toBe("AIzaSyTestSecretKey9999");

    // Downstream AI, Drive, and Social endpoints immediately reflect UI config
    const aiStatus = await owner.get(`/api/v1/workspaces/${wsId}/ai/status`).expect(200);
    expect(aiStatus.body.status.geminiConfigured).toBe(true);

    const driveStatus = await owner
      .get(`/api/v1/workspaces/${wsId}/media/drive/status`)
      .expect(200);
    expect(driveStatus.body.drive.configured).toBe(true);

    const socialStatus = await owner.get(`/api/v1/workspaces/${wsId}/social-accounts`).expect(200);
    const instagram = socialStatus.body.providers.find(
      (p: { provider: string }) => p.provider === "instagram",
    );
    expect(instagram.configured).toBe(true);

    // Clearing secret removes it (verify without server env fallback)
    const savedGeminiKey = env.GEMINI_API_KEY;
    env.GEMINI_API_KEY = "";
    try {
      const clearRes = await owner
        .patch(`/api/v1/workspaces/${wsId}/integrations-config`)
        .set("x-csrf-token", csrf)
        .send({ geminiApiKey: null })
        .expect(200);
      expect(clearRes.body.config.ai.geminiApiKey.configured).toBe(false);
    } finally {
      env.GEMINI_API_KEY = savedGeminiKey;
    }
  });
});
