import { GoogleGenAI, Type } from "@google/genai";
import { AiTextResultSchema } from "@socialmax/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import {
  buildSystemInstruction,
  buildUserPrompt,
  type AITextProvider,
  type AITextRequest,
  type AITextResponse,
} from "./aiTextProvider.js";

export interface GeminiGenAIClient {
  models: {
    generateContent(params: {
      model: string;
      contents: string;
      config?: Record<string, unknown>;
    }): Promise<{
      text?: string;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    }>;
  };
}

function sanitizeProviderErrorMessage(message: string, apiKey: string): string {
  let cleaned = message;
  const trimmedKey = apiKey.trim();
  if (trimmedKey) {
    cleaned = cleaned.split(trimmedKey).join("[REDACTED]");
  }
  return cleaned.replace(/AIza[0-9A-Za-z\-_]{10,}/g, "[REDACTED]");
}

export class GeminiTextProvider implements AITextProvider {
  public readonly providerName = "gemini" as const;
  private readonly apiKey: string;
  private readonly modelName: string;
  private readonly timeoutMs: number;
  private readonly client?: GeminiGenAIClient;

  constructor(
    apiKey: string = env.GEMINI_API_KEY,
    modelName: string = env.GEMINI_TEXT_MODEL,
    timeoutMs: number = env.AI_REQUEST_TIMEOUT_MS,
    client?: GeminiGenAIClient,
  ) {
    this.apiKey = apiKey;
    this.modelName = modelName;
    this.timeoutMs = timeoutMs;
    this.client = client;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey.trim());
  }

  async generateText(request: AITextRequest): Promise<AITextResponse> {
    if (!this.isConfigured()) {
      throw new AppError(
        400,
        "AI_PROVIDER_NOT_CONFIGURED",
        "GEMINI_API_KEY is not configured on the server.",
      );
    }

    const ai = this.client ?? new GoogleGenAI({ apiKey: this.apiKey });

    const generatePromise = ai.models.generateContent({
      model: this.modelName,
      contents: buildUserPrompt(request),
      config: {
        systemInstruction: buildSystemInstruction(request),
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedCta: { type: Type.STRING },
            altText: { type: Type.STRING },
            rationale: { type: Type.STRING },
            variations: { type: Type.ARRAY, items: { type: Type.STRING } },
            warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
            platformVariants: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  platform: { type: Type.STRING },
                  caption: { type: Type.STRING },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ["platform", "caption", "hashtags"],
              },
            },
          },
          required: ["caption", "hashtags", "warnings", "platformVariants"],
        },
      },
    });

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timeoutHandle = setTimeout(() => {
        reject(new AppError(504, "AI_PROVIDER_TIMEOUT", "Gemini request timed out."));
      }, this.timeoutMs);
    });

    try {
      const response = await Promise.race([generatePromise, timeoutPromise]);
      const rawText = response.text ?? "";
      let result: ReturnType<typeof AiTextResultSchema.parse>;
      try {
        const parsedJson = JSON.parse(rawText) as unknown;
        result = AiTextResultSchema.parse(parsedJson);
      } catch {
        throw new AppError(
          502,
          "AI_PROVIDER_INVALID_OUTPUT",
          "Gemini returned an invalid structured response.",
        );
      }

      return {
        provider: "gemini",
        modelName: this.modelName,
        result,
        usage: response.usageMetadata
          ? {
              promptTokens: response.usageMetadata.promptTokenCount,
              completionTokens: response.usageMetadata.candidatesTokenCount,
              totalTokens: response.usageMetadata.totalTokenCount,
            }
          : null,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      const rawMessage = error instanceof Error ? error.message : "Gemini generation failed.";
      const message = sanitizeProviderErrorMessage(rawMessage, this.apiKey);
      if (/429|quota|rate limit/i.test(message)) {
        throw new AppError(
          429,
          "AI_PROVIDER_QUOTA_EXCEEDED",
          "Gemini API quota or rate limit exceeded. Please try again later.",
        );
      }
      if (/401|403|api key|permission/i.test(message)) {
        throw new AppError(
          502,
          "AI_PROVIDER_AUTH_ERROR",
          "Gemini API key is invalid or lacks permission.",
        );
      }
      if (/503|unavailable|high demand|overloaded/i.test(message)) {
        throw new AppError(
          503,
          "AI_PROVIDER_UNAVAILABLE",
          "Gemini API is temporarily experiencing high demand. Please try again shortly.",
        );
      }
      throw new AppError(502, "AI_PROVIDER_ERROR", message);
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }
}
