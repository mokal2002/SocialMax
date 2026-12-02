import crypto from "node:crypto";
import type {
  AiJobSummary,
  AiProviderName,
  AiProviderStatus,
  AiTextResult,
  GenerateAiImageInput,
  GenerateAiTextInput,
  GenerateAiVideoInput,
  MediaAssetSummary,
} from "@socialmax/shared";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import { AiJobModel, type AiJobDocument } from "../../models/AIJob.js";
import { MediaAssetModel } from "../../models/MediaAsset.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import type { AIImageProvider, AIVideoProvider } from "../../providers/ai/aiMediaProvider.js";
import type { AITextProvider } from "../../providers/ai/aiTextProvider.js";
import { GeminiImageProvider } from "../../providers/ai/geminiImageProvider.js";
import { GeminiTextProvider } from "../../providers/ai/geminiTextProvider.js";
import { OpenAiImageProvider } from "../../providers/ai/openaiImageProvider.js";
import { OpenAiTextProvider } from "../../providers/ai/openaiTextProvider.js";
import { UnconfiguredVideoProvider } from "../../providers/ai/videoProvider.js";
import { LocalDevStorageProvider } from "../../providers/storage/localDevStorageProvider.js";
import { toMediaAssetSummary } from "../media/media.service.js";
import { resolveWorkspaceIntegrationConfig } from "../workspaces/integrationConfig.service.js";

export function toAiJobSummary(doc: AiJobDocument): AiJobSummary {
  return {
    id: String(doc._id),
    workspaceId: String(doc.workspaceId),
    userId: String(doc.userId),
    provider: doc.provider,
    modelName: doc.modelName,
    taskType: doc.taskType,
    inputSummary: doc.inputSummary,
    status: doc.status,
    result: (doc.result as AiTextResult | null) ?? null,
    mediaAssetId: doc.mediaAssetId ? String(doc.mediaAssetId) : null,
    providerJobId: doc.providerJobId ?? null,
    costEstimate: doc.costEstimate ?? null,
    usage: doc.usage ?? null,
    error: doc.error ?? null,
    isAiGenerated: true,
    createdAt: doc.createdAt.toISOString(),
  };
}

export function getAiProviderStatus(
  providers: {
    gemini: AITextProvider;
    openai: AITextProvider;
    video: AIVideoProvider;
  } = {
    gemini: new GeminiTextProvider(),
    openai: new OpenAiTextProvider(),
    video: new UnconfiguredVideoProvider(),
  },
): AiProviderStatus {
  const geminiConfigured = providers.gemini.isConfigured();
  const openaiConfigured = providers.openai.isConfigured();
  const defaultProvider: AiProviderName | null = geminiConfigured
    ? "gemini"
    : openaiConfigured
      ? "openai"
      : null;

  return {
    geminiConfigured,
    openaiConfigured,
    videoProviderConfigured: providers.video.isConfigured(),
    defaultProvider,
  };
}

function selectProvider<T extends { isConfigured(): boolean; providerName: AiProviderName }>(
  requested: AiProviderName | undefined,
  providers: { gemini: T; openai: T },
): T {
  if (requested === "gemini") {
    if (!providers.gemini.isConfigured()) {
      throw new AppError(
        400,
        "AI_PROVIDER_NOT_CONFIGURED",
        "Gemini is not configured. Set GEMINI_API_KEY on the server.",
      );
    }
    return providers.gemini;
  }

  if (requested === "openai") {
    if (!providers.openai.isConfigured()) {
      throw new AppError(
        400,
        "AI_PROVIDER_NOT_CONFIGURED",
        "OpenAI is not configured. Set OPENAI_API_KEY on the server.",
      );
    }
    return providers.openai;
  }

  if (providers.gemini.isConfigured()) return providers.gemini;
  if (providers.openai.isConfigured()) return providers.openai;

  throw new AppError(
    400,
    "AI_PROVIDER_NOT_CONFIGURED",
    "No AI provider is configured. Set GEMINI_API_KEY or OPENAI_API_KEY on the server.",
  );
}

export async function resolveWorkspaceAiTextProviders(workspaceId: string): Promise<{
  gemini: AITextProvider;
  openai: AITextProvider;
  video: AIVideoProvider;
}> {
  const cfg = await resolveWorkspaceIntegrationConfig(workspaceId);
  return {
    gemini: new GeminiTextProvider(cfg.ai.geminiApiKey, cfg.ai.geminiTextModel),
    openai: new OpenAiTextProvider(cfg.ai.openaiApiKey, cfg.ai.openaiTextModel),
    video: new UnconfiguredVideoProvider(),
  };
}

export async function generateWorkspaceAiText(
  workspaceId: string,
  userId: string,
  input: GenerateAiTextInput,
  providers?: { gemini: AITextProvider; openai: AITextProvider },
): Promise<AiJobSummary> {
  const resolvedProviders = providers ?? (await resolveWorkspaceAiTextProviders(workspaceId));
  const provider = selectProvider(input.provider, resolvedProviders);
  const workspace = await WorkspaceModel.findById(workspaceId);
  const inputSummary = `${input.taskType} (${input.platforms.join(", ")}) — ${input.topic.slice(0, 80)}`;

  try {
    const response = await provider.generateText({
      ...input,
      brandVoice: workspace?.brandVoice ?? "",
      brandGuidelines: workspace?.brandGuidelines ?? "",
    });

    const job = await AiJobModel.create({
      workspaceId,
      userId,
      provider: response.provider,
      modelName: response.modelName,
      taskType: input.taskType,
      inputSummary,
      status: "completed",
      result: response.result,
      usage: response.usage,
      error: null,
    });

    return toAiJobSummary(job);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI generation failed.";
    await AiJobModel.create({
      workspaceId,
      userId,
      provider: provider.providerName,
      modelName: "unknown",
      taskType: input.taskType,
      inputSummary,
      status: "failed",
      result: null,
      usage: null,
      error: message,
    });
    throw error;
  }
}

export async function generateWorkspaceAiImage(
  workspaceId: string,
  userId: string,
  input: GenerateAiImageInput,
  providers?: { gemini: AIImageProvider; openai: AIImageProvider },
): Promise<{ job: AiJobSummary; asset: MediaAssetSummary }> {
  let resolvedProviders = providers;
  if (!resolvedProviders) {
    const cfg = await resolveWorkspaceIntegrationConfig(workspaceId);
    resolvedProviders = {
      gemini: new GeminiImageProvider(cfg.ai.geminiApiKey),
      openai: new OpenAiImageProvider(cfg.ai.openaiApiKey),
    };
  }
  const provider = selectProvider(input.provider, resolvedProviders);
  const inputSummary = `image (${input.aspectRatio}, ${input.platform}) — ${input.prompt.slice(0, 70)}`;

  try {
    const response = await provider.generateImage(input);

    if (env.NODE_ENV === "production") {
      // Production should archive to Drive/S3 when configured; local_demo is dev/test fallback.
    }

    const storage = new LocalDevStorageProvider();
    const randomName = `${crypto.randomUUID()}.png`;
    const uploaded = await storage.upload({
      workspaceId,
      buffer: response.buffer,
      fileName: randomName,
      mimeType: response.mimeType,
    });

    const asset = await MediaAssetModel.create({
      workspaceId,
      createdBy: userId,
      provider: uploaded.provider,
      providerFileId: uploaded.providerFileId,
      name: `ai-${input.aspectRatio.replace(":", "x")}-${Date.now()}.png`,
      mimeType: response.mimeType,
      sizeBytes: response.buffer.length,
      folderName: "AI-Generated",
      source: "ai_generated",
      isPrivate: true,
      generationMetadata: {
        provider: response.provider,
        modelName: response.modelName,
        prompt: input.prompt,
        aspectRatio: input.aspectRatio,
        style: input.style,
      },
    });

    const job = await AiJobModel.create({
      workspaceId,
      userId,
      provider: response.provider,
      modelName: response.modelName,
      taskType: "image",
      inputSummary,
      status: "completed",
      mediaAssetId: asset._id,
      costEstimate: response.costEstimate,
      error: null,
    });

    return {
      job: toAiJobSummary(job),
      asset: toMediaAssetSummary(asset),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI image generation failed.";
    await AiJobModel.create({
      workspaceId,
      userId,
      provider: provider.providerName,
      modelName: "unknown",
      taskType: "image",
      inputSummary,
      status: "failed",
      error: message,
    });
    throw error;
  }
}

export async function startWorkspaceAiVideo(
  workspaceId: string,
  userId: string,
  input: GenerateAiVideoInput,
  videoProvider: AIVideoProvider = new UnconfiguredVideoProvider(),
): Promise<AiJobSummary> {
  const started = await videoProvider.startVideoJob(input);
  const job = await AiJobModel.create({
    workspaceId,
    userId,
    provider: started.provider,
    modelName: started.modelName,
    taskType: "video",
    inputSummary: `video (${input.aspectRatio}, ${input.durationSeconds}s) — ${input.prompt.slice(0, 70)}`,
    status: "queued",
    providerJobId: started.providerJobId,
    costEstimate: started.costEstimate,
    error: null,
  });

  return toAiJobSummary(job);
}

export async function getWorkspaceAiJob(
  workspaceId: string,
  jobId: string,
  videoProvider: AIVideoProvider = new UnconfiguredVideoProvider(),
): Promise<AiJobSummary> {
  if (!mongoose.isValidObjectId(jobId)) {
    throw new AppError(400, "INVALID_JOB_ID", "Invalid AI job ID.");
  }

  const job = await AiJobModel.findOne({ _id: jobId, workspaceId });
  if (!job) {
    throw new AppError(404, "AI_JOB_NOT_FOUND", "AI job not found in this workspace.");
  }

  if (
    job.taskType === "video" &&
    (job.status === "queued" || job.status === "processing") &&
    job.providerJobId &&
    videoProvider.isConfigured()
  ) {
    const polled = await videoProvider.pollVideoJob(job.providerJobId);
    job.status = polled.status;
    if (polled.error) job.error = polled.error;
    await job.save();
  }

  return toAiJobSummary(job);
}

export async function cancelWorkspaceAiJob(
  workspaceId: string,
  jobId: string,
  videoProvider: AIVideoProvider = new UnconfiguredVideoProvider(),
): Promise<AiJobSummary> {
  if (!mongoose.isValidObjectId(jobId)) {
    throw new AppError(400, "INVALID_JOB_ID", "Invalid AI job ID.");
  }

  const job = await AiJobModel.findOne({ _id: jobId, workspaceId });
  if (!job) {
    throw new AppError(404, "AI_JOB_NOT_FOUND", "AI job not found in this workspace.");
  }

  if (job.status === "queued" || job.status === "processing") {
    if (job.providerJobId && videoProvider.isConfigured()) {
      await videoProvider.cancelVideoJob(job.providerJobId);
    }
    job.status = "cancelled";
    await job.save();
  }

  return toAiJobSummary(job);
}

export async function listWorkspaceAiHistory(workspaceId: string): Promise<AiJobSummary[]> {
  const jobs = await AiJobModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(30);
  return jobs.map(toAiJobSummary);
}
