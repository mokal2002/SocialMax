import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { connectDatabase, disconnectDatabase } from "../../config/database.js";
import { env } from "../../config/env.js";
import { AiJobModel } from "../../models/AIJob.js";
import { SessionModel } from "../../models/Session.js";
import { UserModel } from "../../models/User.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import { WorkspaceMemberModel } from "../../models/WorkspaceMember.js";
import type { AIImageProvider, AIVideoProvider } from "../../providers/ai/aiMediaProvider.js";
import type { AITextProvider } from "../../providers/ai/aiTextProvider.js";
import {
  GeminiTextProvider,
  type GeminiGenAIClient,
} from "../../providers/ai/geminiTextProvider.js";
import { OpenAiTextProvider } from "../../providers/ai/openaiTextProvider.js";
import {
  cancelWorkspaceAiJob,
  generateWorkspaceAiImage,
  generateWorkspaceAiText,
  getWorkspaceAiJob,
  listWorkspaceAiHistory,
  startWorkspaceAiVideo,
} from "./ai.service.js";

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
    const savedGeminiKey = env.GEMINI_API_KEY;
    const savedOpenAiKey = env.OPENAI_API_KEY;
    env.GEMINI_API_KEY = "";
    env.OPENAI_API_KEY = "";
    try {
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
    } finally {
      env.GEMINI_API_KEY = savedGeminiKey;
      env.OPENAI_API_KEY = savedOpenAiKey;
    }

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

    // Image generation saves MediaAsset with source: "ai_generated"
    const mockImageProvider: AIImageProvider = {
      providerName: "gemini",
      isConfigured: () => true,
      generateImage: async () => ({
        provider: "gemini",
        modelName: "imagen-4.0-generate-001",
        mimeType: "image/png",
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        costEstimate: null,
      }),
    };

    const imgResult = await generateWorkspaceAiImage(
      wsId,
      aliceUserId,
      {
        prompt: "Minimalist SaaS dashboard desk setup",
        aspectRatio: "1:1",
        style: "Modern editorial",
        platform: "instagram",
      },
      { gemini: mockImageProvider, openai: mockImageProvider },
    );
    expect(imgResult.asset.source).toBe("ai_generated");
    expect(imgResult.asset.workspaceId).toBe(wsId);
    expect(imgResult.job.mediaAssetId).toBe(imgResult.asset.id);

    // Video generation requires confirmBillable=true and rejects unconfigured provider
    const missingConfirm = await alice
      .post(`/api/v1/workspaces/${wsId}/ai/generate-video`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ prompt: "Product launch teaser", confirmBillable: false });
    expect(missingConfirm.status).toBe(400);

    const unconfiguredVideo = await alice
      .post(`/api/v1/workspaces/${wsId}/ai/generate-video`)
      .set("X-CSRF-Token", aliceCsrf)
      .send({ prompt: "Product launch teaser", confirmBillable: true });
    expect(unconfiguredVideo.status).toBe(400);
    expect(unconfiguredVideo.body.error.code).toBe("AI_VIDEO_PROVIDER_NOT_CONFIGURED");

    // Async video job lifecycle (queued -> completed, plus cancellation)
    const mockVideoProvider: AIVideoProvider = {
      providerName: "veo",
      isConfigured: () => true,
      startVideoJob: async () => ({
        provider: "veo",
        modelName: "veo-2.0",
        providerJobId: "vid_job_99",
        costEstimate: "~$0.50",
      }),
      pollVideoJob: async () => ({ status: "completed" }),
      cancelVideoJob: async () => undefined,
    };

    const startedVideo = await startWorkspaceAiVideo(
      wsId,
      aliceUserId,
      {
        prompt: "Animated brand intro",
        aspectRatio: "16:9",
        durationSeconds: 6,
        confirmBillable: true,
      },
      mockVideoProvider,
    );
    expect(startedVideo.status).toBe("queued");

    const polledVideo = await getWorkspaceAiJob(wsId, startedVideo.id, mockVideoProvider);
    expect(polledVideo.status).toBe("completed");

    const startedVideo2 = await startWorkspaceAiVideo(
      wsId,
      aliceUserId,
      {
        prompt: "Second intro",
        aspectRatio: "9:16",
        durationSeconds: 4,
        confirmBillable: true,
      },
      mockVideoProvider,
    );
    const cancelledVideo = await cancelWorkspaceAiJob(wsId, startedVideo2.id, mockVideoProvider);
    expect(cancelledVideo.status).toBe("cancelled");
  });
});

describe("GeminiTextProvider (mocked SDK client)", () => {
  it("throws 400 AI_PROVIDER_NOT_CONFIGURED when API key is missing", async () => {
    const provider = new GeminiTextProvider("", "gemini-3-flash-preview", 5000);
    expect(provider.isConfigured()).toBe(false);
    await expect(
      provider.generateText({
        taskType: "caption",
        platforms: ["instagram"],
        tone: "professional",
        language: "English",
        topic: "Spring launch",
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: "AI_PROVIDER_NOT_CONFIGURED" });
  });

  it("supports all Composer AI actions and propagates prompt constraints and brand voice", async () => {
    const calls: Array<{ model: string; contents: string; config?: Record<string, unknown> }> = [];
    const mockClient: GeminiGenAIClient = {
      models: {
        generateContent: async (params) => {
          calls.push(params);
          return {
            text: JSON.stringify({
              caption: "Launch your workflow faster with SocialMax.",
              hashtags: ["#SocialMax", "#Launch"],
              suggestedCta: "Start your free trial today",
              altText: "Minimalist SaaS dashboard mockup",
              rationale: "Focused on speed and clarity.",
              variations: ["Option A", "Option B"],
              warnings: [],
              platformVariants: [
                {
                  platform: "linkedin",
                  caption: "LinkedIn variant caption",
                  hashtags: ["#B2B", "#SaaS"],
                },
              ],
            }),
            usageMetadata: {
              promptTokenCount: 120,
              candidatesTokenCount: 65,
              totalTokenCount: 185,
            },
          };
        },
      },
    };

    const provider = new GeminiTextProvider(
      "test-gemini-key",
      "gemini-3-flash-preview",
      5000,
      mockClient,
    );

    const taskTypes = [
      "caption",
      "hashtags",
      "caption_hashtags",
      "rewrite",
      "shorten",
      "expand",
      "translate",
      "cta",
      "variations",
    ] as const;

    for (const taskType of taskTypes) {
      const response = await provider.generateText({
        taskType,
        platforms: ["linkedin", "instagram"],
        tone: "bold",
        language: "English",
        targetLanguage: taskType === "translate" ? "Spanish" : undefined,
        audience: "SaaS founders",
        length: "short",
        topic: "SocialMax v2 launch",
        objective: "drive signups",
        keywordsToInclude: "automation, analytics",
        hashtagsToAvoid: "#spam",
        variationCount: 2,
        referenceText: "Original draft caption.",
        brandVoice: "Confident and crisp",
        brandGuidelines: "Avoid hype words",
      });

      expect(response.provider).toBe("gemini");
      expect(response.modelName).toBe("gemini-3-flash-preview");
      expect(response.result.caption).toContain("SocialMax");
      expect(response.result.suggestedCta).toBe("Start your free trial today");
      expect(response.result.variations).toEqual(["Option A", "Option B"]);
      expect(response.result.platformVariants[0]?.platform).toBe("linkedin");
      expect(response.usage).toEqual({
        promptTokens: 120,
        completionTokens: 65,
        totalTokens: 185,
      });
    }

    expect(calls).toHaveLength(taskTypes.length);
    const firstCall = calls[0];
    expect(firstCall?.model).toBe("gemini-3-flash-preview");
    expect(firstCall?.contents).toContain("drive signups");
    expect(firstCall?.contents).toContain("automation, analytics");
    expect(firstCall?.contents).toContain("#spam");
    expect(String(firstCall?.config?.systemInstruction)).toContain("Confident and crisp");
    expect(String(firstCall?.config?.systemInstruction)).toContain("Avoid hype words");
  });

  it("maps quota, auth, timeout, invalid JSON, and redacts leaked keys in errors", async () => {
    const quotaClient: GeminiGenAIClient = {
      models: {
        generateContent: async () => {
          throw new Error("429 Resource has been exhausted (quota)");
        },
      },
    };
    await expect(
      new GeminiTextProvider("k1", "gemini-3-flash-preview", 5000, quotaClient).generateText({
        taskType: "caption",
        platforms: ["x"],
        tone: "casual",
        language: "English",
        topic: "Test",
      }),
    ).rejects.toMatchObject({ statusCode: 429, code: "AI_PROVIDER_QUOTA_EXCEEDED" });

    const authClient: GeminiGenAIClient = {
      models: {
        generateContent: async () => {
          throw new Error("403 API key not valid");
        },
      },
    };
    await expect(
      new GeminiTextProvider("k1", "gemini-3-flash-preview", 5000, authClient).generateText({
        taskType: "caption",
        platforms: ["x"],
        tone: "casual",
        language: "English",
        topic: "Test",
      }),
    ).rejects.toMatchObject({ statusCode: 502, code: "AI_PROVIDER_AUTH_ERROR" });

    const invalidJsonClient: GeminiGenAIClient = {
      models: {
        generateContent: async () => ({ text: "{not-valid-json" }),
      },
    };
    await expect(
      new GeminiTextProvider("k1", "gemini-3-flash-preview", 5000, invalidJsonClient).generateText({
        taskType: "caption",
        platforms: ["x"],
        tone: "casual",
        language: "English",
        topic: "Test",
      }),
    ).rejects.toMatchObject({ statusCode: 502, code: "AI_PROVIDER_INVALID_OUTPUT" });

    const slowClient: GeminiGenAIClient = {
      models: {
        generateContent: () => new Promise(() => undefined),
      },
    };
    await expect(
      new GeminiTextProvider("k1", "gemini-3-flash-preview", 20, slowClient).generateText({
        taskType: "caption",
        platforms: ["x"],
        tone: "casual",
        language: "English",
        topic: "Test",
      }),
    ).rejects.toMatchObject({ statusCode: 504, code: "AI_PROVIDER_TIMEOUT" });

    const leakyClient: GeminiGenAIClient = {
      models: {
        generateContent: async () => {
          throw new Error("Upstream failure for AIzaSyFakeKey1234567890");
        },
      },
    };
    await expect(
      new GeminiTextProvider(
        "AIzaSyFakeKey1234567890",
        "gemini-3-flash-preview",
        5000,
        leakyClient,
      ).generateText({
        taskType: "caption",
        platforms: ["x"],
        tone: "casual",
        language: "English",
        topic: "Test",
      }),
    ).rejects.toMatchObject({
      statusCode: 502,
      code: "AI_PROVIDER_ERROR",
      message: "Upstream failure for [REDACTED]",
    });

    const unavailableClient: GeminiGenAIClient = {
      models: {
        generateContent: async () => {
          throw new Error("503 This model is currently experiencing high demand.");
        },
      },
    };
    await expect(
      new GeminiTextProvider("k1", "gemini-3.5-flash-lite", 5000, unavailableClient).generateText({
        taskType: "caption",
        platforms: ["x"],
        tone: "casual",
        language: "English",
        topic: "Test",
      }),
    ).rejects.toMatchObject({ statusCode: 503, code: "AI_PROVIDER_UNAVAILABLE" });
  });
});

describe.skipIf(process.env.RUN_LIVE_GEMINI_TESTS !== "true" || !process.env.GEMINI_API_KEY)(
  "GeminiTextProvider (opt-in live integration)",
  () => {
    it("generates structured caption and hashtags from real Gemini API", async () => {
      const provider = new GeminiTextProvider();
      const response = await provider.generateText({
        taskType: "caption_hashtags",
        platforms: ["linkedin"],
        tone: "professional",
        language: "English",
        topic: "Announcing our Q4 developer productivity release",
        objective: "educate developers",
        keywordsToInclude: "workflow",
      });

      expect(response.provider).toBe("gemini");
      expect(response.result.caption.length).toBeGreaterThan(10);
      expect(Array.isArray(response.result.hashtags)).toBe(true);
    }, 30000);
  },
);
