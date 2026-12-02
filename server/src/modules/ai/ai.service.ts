import type {
  AiJobSummary,
  AiProviderName,
  AiProviderStatus,
  AiTextResult,
  GenerateAiTextInput,
} from "@socialmax/shared";
import { AppError } from "../../middleware/errorHandler.js";
import { AiJobModel, type AiJobDocument } from "../../models/AIJob.js";
import { WorkspaceModel } from "../../models/Workspace.js";
import type { AITextProvider } from "../../providers/ai/aiTextProvider.js";
import { GeminiTextProvider } from "../../providers/ai/geminiTextProvider.js";
import { OpenAiTextProvider } from "../../providers/ai/openaiTextProvider.js";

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
    usage: doc.usage ?? null,
    error: doc.error ?? null,
    isAiGenerated: true,
    createdAt: doc.createdAt.toISOString(),
  };
}

export function getAiProviderStatus(
  providers: { gemini: AITextProvider; openai: AITextProvider } = {
    gemini: new GeminiTextProvider(),
    openai: new OpenAiTextProvider(),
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
    defaultProvider,
  };
}

function selectProvider(
  requested: AiProviderName | undefined,
  providers: { gemini: AITextProvider; openai: AITextProvider },
): AITextProvider {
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
    "No AI text provider is configured. Set GEMINI_API_KEY or OPENAI_API_KEY on the server.",
  );
}

export async function generateWorkspaceAiText(
  workspaceId: string,
  userId: string,
  input: GenerateAiTextInput,
  providers: { gemini: AITextProvider; openai: AITextProvider } = {
    gemini: new GeminiTextProvider(),
    openai: new OpenAiTextProvider(),
  },
): Promise<AiJobSummary> {
  const provider = selectProvider(input.provider, providers);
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

export async function listWorkspaceAiHistory(workspaceId: string): Promise<AiJobSummary[]> {
  const jobs = await AiJobModel.find({ workspaceId }).sort({ createdAt: -1 }).limit(30);
  return jobs.map(toAiJobSummary);
}
