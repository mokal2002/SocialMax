import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { AiJobModel } from "../../models/AIJob.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import type { AITextProvider } from "../../providers/ai/aiTextProvider.js";
import { OpenAiTextProvider } from "../../providers/ai/openaiTextProvider.js";
import { generateWorkspaceAiText, listWorkspaceAiHistory } from "./ai.service.js";

describe("Phase 5: AI Text Generation & History API", () => {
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
      AiJobModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("handles OpenAI success, quota 429, and timeout errors", async () => {
    const okFetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  caption: "Clear product update for teams.",
                  hashtags: ["#SaaS", "#SocialMedia"],
                  warnings: [],
                  platformVariants: [],
                }),
              },
            },
          ],
          usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
        }),
        { status: 200 },
      );
    });

    const provider = new OpenAiTextProvider(
      "test-key",
      "gpt-4o-mini",
      5000,
      okFetch as typeof fetch,
    );
    const okRes = await provider.generateText({
      taskType: "caption",
      topic: "Product launch",
      platforms: ["linkedin"],
      tone: "Clear",
      language: "English",
      audience: "Founders",
      length: "short",
      referenceText: "",
    });
    expect(okRes.result.caption).toBe("Clear product update for teams.");
    expect(okRes.usage?.totalTokens).toBe(60);

    const quotaFetch = vi.fn(async () => new Response("rate limited", { status: 429 }));
    const quotaProvider = new OpenAiTextProvider(
      "test-key",
      "gpt-4o-mini",
      5000,
      quotaFetch as typeof fetch,
    );
    await expect(
      quotaProvider.generateText({
        taskType: "caption",
        topic: "Product launch",
        platforms: ["linkedin"],
        tone: "Clear",
        language: "English",
        audience: "Founders",
        length: "short",
        referenceText: "",
      }),
    ).rejects.toThrow("quota or rate limit");

    const timeoutFetch = vi.fn(async () => {
      const err = new Error("aborted");
      err.name = "AbortError";
      throw err;
    });
    const timeoutProvider = new OpenAiTextProvider(
      "test-key",
      "gpt-4o-mini",
      100,
      timeoutFetch as typeof fetch,
    );
    await expect(
      timeoutProvider.generateText({
        taskType: "caption",
        topic: "Product launch",
        platforms: ["linkedin"],
        tone: "Clear",
        language: "English",
        audience: "Founders",
        length: "short",
        referenceText: "",
      }),
    ).rejects.toThrow("timed out");
  });

  it("persists AIJob history with workspace brand voice and enforces RBAC + provider config errors", async () => {
    const alice = request.agent(app);
    const bob = request.agent(app);

    const aliceReg = await alice.post("/api/v1/auth/register").send({
      name: "Alice",
      email: "alice@ai.test",
      password: "Password123!",
      workspaceName: "Alice AI",
    });
    const wsId = aliceReg.body.workspaces[0].id as string;
    const aliceUserId = aliceReg.body.user.id as string;
    const aliceCsrf = aliceReg.body.csrfToken as string;

    const bobReg = await bob.post("/api/v1/auth/register").send({
      name: "Bob",
      email: "bob@ai.test",
      password: "Password123!",
      workspaceName: "Bob AI",
    });
    const bobCsrf = bobReg.body.csrfToken as string;

    // Missing provider keys returns helpful 400 error
    const statusRes = await alice.get(`/api/v1/workspaces/${wsId}/ai/status`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.status.defaultProvider).toBeNull();

    const unconfiguredRes = await alice
      .post(`/api/v1/workspaces/${wsId}/ai/generate-text`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({
        taskType: "caption",
        topic: "Announcing our new workflow",
        platforms: ["linkedin"],
      });
    expect(unconfiguredRes.status).toBe(400);
    expect(unconfiguredRes.body.error.code).toBe("AI_PROVIDER_NOT_CONFIGURED");

    // Non-member cannot access workspace AI history
    const bobHistory = await bob.get(`/api/v1/workspaces/${wsId}/ai/history`);
    expect(bobHistory.status).toBe(403);

    // Viewer cannot invoke generate-text
    await alice
      .post(`/api/v1/workspaces/${wsId}/members`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ email: "bob@ai.test", role: "viewer" });

    const viewerGen = await bob
      .post(`/api/v1/workspaces/${wsId}/ai/generate-text`)
      .set("X-CSRF-Token", bobCsrf)
      .send({
        taskType: "caption",
        topic: "Announcing our new workflow",
        platforms: ["linkedin"],
      });
    expect(viewerGen.status).toBe(403);

    // Service-level test with mock AITextProvider
    const mockProvider: AITextProvider = {
      providerName: "gemini",
      isConfigured: () => true,
      generateText: async (req) => ({
        provider: "gemini",
        modelName: "gemini-3-flash-preview",
        result: {
          caption: `Draft for ${req.topic}`,
          hashtags: ["#SocialMax"],
          warnings: ["Verify any product dates before publishing."],
          platformVariants: [{ platform: "linkedin", caption: `LI: ${req.topic}`, hashtags: [] }],
        },
        usage: { totalTokens: 55 },
      }),
    };

    const job = await generateWorkspaceAiText(
      wsId,
      aliceUserId,
      {
        taskType: "caption",
        topic: "Spring Update",
        platforms: ["linkedin"],
        tone: "Clear",
        language: "English",
        audience: "Creators",
        length: "medium",
        referenceText: "",
      },
      { gemini: mockProvider, openai: mockProvider },
    );
    expect(job.status).toBe("completed");
    expect(job.isAiGenerated).toBe(true);

    const history = await listWorkspaceAiHistory(wsId);
    expect(history).toHaveLength(1);
    expect(history[0]?.result?.caption).toBe("Draft for Spring Update");
  });
});
